"""Venue layouts and reserved-show publishing."""

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models
from ..timeutils import as_utc

# code, name, tier, colour, x, y, start_x, start_y, rows, seats_per_row, price multiplier
STANDARD_SECTIONS = [
    ("VIP", "VIP", "VIP", "#d8ff6a", 300, 108, 300, 148, 2, 12, 2.333),
    ("PREM-L", "Premium Left", "PREMIUM", "#f3a08b", 60, 210, 80, 246, 3, 8, 1.667),
    ("PREM-R", "Premium Right", "PREMIUM", "#f3a08b", 510, 210, 530, 246, 3, 8, 1.667),
    ("REG", "Regular", "REGULAR", "#c9c1ee", 240, 318, 250, 354, 5, 14, 1.0),
    ("ACC", "Accessible", "ACCESSIBLE", "#8fd3ff", 50, 480, 70, 505, 1, 2, 1.0),
]

LAYOUTS = {
    "grand-hall": "Grand Hall",
    "studio": "Studio",
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def ensure_venue(db: Session, name: str, address: str = "", layout_key: str = "grand-hall") -> models.Venue:
    venue = db.scalar(select(models.Venue).where(models.Venue.name == name))
    if venue:
        return venue

    venue = models.Venue(name=name, address=address, layout_key=layout_key)
    db.add(venue)
    db.flush()

    for sort_order, (code, section_name, tier, color, x, y, start_x, start_y, rows, per_row, _) in enumerate(STANDARD_SECTIONS):
        section = models.VenueSection(
            venue_id=venue.id,
            code=code,
            name=section_name,
            tier=tier,
            color=color,
            sort_order=sort_order,
            x=x,
            y=y,
        )
        db.add(section)
        db.flush()
        for row_index in range(rows):
            row_label = chr(ord("A") + row_index) if code != "ACC" else "W"
            for number in range(1, per_row + 1):
                view_score = round(max(0.1, 1 - (start_y + row_index * 28 - 148) / 420), 2)
                db.add(models.Seat(
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=number,
                    x=start_x + (number - 1) * 28,
                    y=start_y + row_index * 28,
                    kind="accessible" if code == "ACC" else "seat",
                    view_score=view_score,
                ))
    db.flush()
    return venue


def price_cents_for(base_price: float, multiplier: float) -> int:
    # Round to the nearest ₹50 so tier prices stay tidy.
    cents = base_price * multiplier * 100
    return max(5000, int(round(cents / 5000)) * 5000)


def create_reserved_show(
    db: Session,
    event: models.Event | None,
    venue_name: str,
    starts_at: datetime,
    doors_at: datetime | None = None,
    layout_key: str = "grand-hall",
    address: str = "",
    force: bool = False,
) -> models.Show:
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if layout_key not in LAYOUTS:
        raise HTTPException(status_code=400, detail="Unknown venue layout")
    if as_utc(starts_at) <= _now():
        raise HTTPException(status_code=400, detail="Choose a future show time")
    if event.shows and not force:
        raise HTTPException(status_code=409, detail="This event already has a reserved show")
    if event.bookings and not force:
        raise HTTPException(status_code=409, detail="This event already has booking history and cannot switch to reserved seating")

    venue = ensure_venue(db, venue_name.strip(), address.strip(), layout_key)
    seats = db.execute(
        select(models.Seat, models.VenueSection)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.VenueSection.venue_id == venue.id)
        .order_by(models.VenueSection.sort_order, models.Seat.row_label, models.Seat.seat_number)
    ).all()
    if not seats:
        raise HTTPException(status_code=400, detail="This venue has no seats")

    multipliers = {code: multiplier for code, _, _, _, _, _, _, _, _, _, multiplier in STANDARD_SECTIONS}
    show = models.Show(
        event_id=event.id,
        venue_id=venue.id,
        starts_at=starts_at,
        doors_at=doors_at or (starts_at - timedelta(hours=1)),
        booking_mode="reserved",
        capacity=len(seats),
        status="scheduled",
    )
    db.add(show)
    db.flush()

    for seat, section in seats:
        db.add(models.ShowSeat(
            show_id=show.id,
            seat_id=seat.id,
            price_cents=price_cents_for(event.ticket_price, multipliers.get(section.code, 1.0)),
            status="available",
        ))

    event.seats_available = len(seats)
    db.commit()
    db.refresh(show)
    return show
