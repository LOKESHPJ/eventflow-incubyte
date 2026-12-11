"""Venue layouts, standing room and reserved-show publishing."""

from datetime import datetime, timedelta, timezone
from math import cos, pi, radians, sin

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models
from ..timeutils import as_utc

# Conference / straight theatre: code, name, tier, colour, x, y, start_x, start_y, rows, seats_per_row, price multiplier
CONFERENCE_SECTIONS = [
    ("VIP", "VIP", "VIP", "#d8ff6a", 300, 108, 300, 148, 2, 12, 2.333),
    ("PREM-L", "Premium Left", "PREMIUM", "#f3a08b", 60, 210, 80, 246, 3, 8, 1.667),
    ("PREM-R", "Premium Right", "PREMIUM", "#f3a08b", 510, 210, 530, 246, 3, 8, 1.667),
    ("REG", "Regular", "REGULAR", "#c9c1ee", 240, 318, 250, 354, 5, 14, 1.0),
    ("ACC", "Accessible", "ACCESSIBLE", "#8fd3ff", 50, 480, 70, 505, 1, 2, 1.0),
]

WORKSHOP_SECTIONS = [
    ("FRONT", "Front tables", "VIP", "#d8ff6a", 300, 120, 220, 158, 2, 10, 1.5),
    ("BACK", "Back tables", "REGULAR", "#c9c1ee", 300, 250, 200, 288, 4, 12, 1.0),
    ("ACC", "Accessible", "ACCESSIBLE", "#8fd3ff", 80, 430, 90, 458, 1, 2, 1.0),
]

LAYOUTS = {
    "theatre": "Theatre Â· curved auditorium",
    "conference": "Conference Â· straight rows",
    "workshop": "Workshop Â· tables",
    "stadium": "Stadium Â· circular bowl",
    "comedy": "Comedy Â· half circle",
    "standing": "Standing room Â· no seats",
}

PRICE_MULTIPLIERS = {
    **{code: multiplier for code, _, _, _, _, _, _, _, _, _, multiplier in CONFERENCE_SECTIONS},
    **{code: multiplier for code, _, _, _, _, _, _, _, _, _, multiplier in WORKSHOP_SECTIONS},
    "ORCH-C": 1.8,
    "ORCH-L": 1.4,
    "ORCH-R": 1.4,
    "MEZZ": 1.0,
    "MEZZ-L": 1.0,
    "MEZZ-C": 1.0,
    "MEZZ-R": 1.0,
    "BALC": 0.8,
    "BALC-L": 0.8,
    "BALC-C": 0.8,
    "BALC-R": 0.8,
    "ACC": 0.9,
    "LOWER": 2.0,
    "MID": 1.5,
    "UPPER": 1.0,
    "STALLS": 2.0,
    "CIRCLE": 1.4,
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _add_straight_sections(db: Session, venue: models.Venue, definitions: list[tuple]) -> None:
    for sort_order, (code, name, tier, color, x, y, start_x, start_y, rows, per_row, multiplier) in enumerate(definitions):
        section = models.VenueSection(
            venue_id=venue.id,
            code=code,
            name=name,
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
                    price_tier=tier,
                    price_multiplier=multiplier,
                ))
    db.flush()


def _add_stadium_layout(db: Session, venue: models.Venue) -> None:
    center_x, center_y = 400, 300
    rings = [
        ("LOWER", "Lower bowl", "VIP", "#d8ff6a", 118, 24, 1.0, 2.0),
        ("MID", "Mid bowl", "PREMIUM", "#f3a08b", 174, 32, 0.8, 1.5),
        ("UPPER", "Upper bowl", "REGULAR", "#c9c1ee", 230, 40, 0.6, 1.0),
    ]
    for sort_order, (code, name, tier, color, radius, count, view, multiplier) in enumerate(rings):
        section = models.VenueSection(
            venue_id=venue.id, code=code, name=name, tier=tier, color=color,
            sort_order=sort_order, x=center_x, y=center_y,
        )
        db.add(section)
        db.flush()
        for row_index in range(2):
            row_label = chr(ord("A") + row_index)
            ring_radius = radius + row_index * 28
            for index in range(count):
                theta = (2 * pi * index / count) - (pi / 2)
                db.add(models.Seat(
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=index + 1,
                    x=round(center_x + ring_radius * cos(theta)),
                    y=round(center_y + ring_radius * sin(theta)),
                    kind="seat",
                    view_score=round(max(0.2, view - row_index * 0.08), 2),
                    price_tier=tier,
                    price_multiplier=multiplier,
                ))

    section = models.VenueSection(
        venue_id=venue.id, code="ACC", name="Accessible", tier="ACCESSIBLE",
        color="#8fd3ff", sort_order=len(rings), x=center_x, y=center_y,
    )
    db.add(section)
    db.flush()
    for index in range(4):
        theta = (pi / 2) + (index - 1.5) * 0.2
        db.add(models.Seat(
            section_id=section.id,
            row_label="W",
            seat_number=index + 1,
            x=round(center_x + 86 * cos(theta)),
            y=round(center_y + 86 * sin(theta)),
            kind="accessible",
            view_score=1.0,
            price_tier="ACCESSIBLE",
            price_multiplier=1.0,
        ))
    db.flush()


def _add_comedy_layout(db: Session, venue: models.Venue) -> None:
    stage_x, stage_y = 400, 90
    rings = [
        ("STALLS", "Stalls", "VIP", "#d8ff6a", 140, 14, 1.0, 2.0),
        ("CIRCLE", "Circle", "PREMIUM", "#f3a08b", 204, 18, 0.8, 1.4),
    ]
    for sort_order, (code, name, tier, color, radius, count, view, multiplier) in enumerate(rings):
        section = models.VenueSection(
            venue_id=venue.id, code=code, name=name, tier=tier, color=color,
            sort_order=sort_order, x=stage_x, y=stage_y,
        )
        db.add(section)
        db.flush()
        for row_index in range(2):
            row_label = chr(ord("A") + row_index)
            ring_radius = radius + row_index * 28
            for index in range(count):
                theta = radians(20 + (140 * index / max(1, count - 1)))
                db.add(models.Seat(
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=index + 1,
                    x=round(stage_x + ring_radius * cos(theta)),
                    y=round(stage_y + ring_radius * sin(theta)),
                    kind="seat",
                    view_score=round(max(0.25, view - row_index * 0.08), 2),
                    price_tier=tier,
                    price_multiplier=multiplier,
                ))

    section = models.VenueSection(
        venue_id=venue.id, code="ACC", name="Accessible", tier="ACCESSIBLE",
        color="#8fd3ff", sort_order=len(rings), x=stage_x, y=stage_y,
    )
    db.add(section)
    db.flush()
    for index in range(2):
        theta = radians(78 + index * 24)
        db.add(models.Seat(
            section_id=section.id,
            row_label="W",
            seat_number=index + 1,
            x=round(stage_x + 112 * cos(theta)),
            y=round(stage_y + 112 * sin(theta)),
            kind="accessible",
            view_score=1.0,
            price_tier="ACCESSIBLE",
            price_multiplier=1.0,
        ))
    db.flush()


def _add_theatre_layout(db: Session, venue: models.Venue) -> None:
    stage_x, stage_y = 460, 100
    blocks = [
        # code, name, tier, colour, start x, start y, columns, rows, x gap, y gap, view score
        ("ORCH-L", "Orchestra left", "PREMIUM", "#b16cff", 150, 250, 5, 6, 30, 30, 0.85),
        ("ORCH-C", "Orchestra centre", "VIP", "#f25f7a", 320, 250, 10, 6, 30, 30, 1.0),
        ("ORCH-R", "Orchestra right", "PREMIUM", "#b16cff", 650, 250, 5, 6, 30, 30, 0.85),
        ("MEZZ-L", "Mezzanine left", "REGULAR", "#4fa3ff", 210, 460, 4, 4, 30, 30, 0.65),
        ("MEZZ-C", "Mezzanine centre", "REGULAR", "#4fa3ff", 350, 460, 8, 4, 30, 30, 0.7),
        ("MEZZ-R", "Mezzanine right", "REGULAR", "#4fa3ff", 610, 460, 4, 4, 30, 30, 0.65),
        ("BALC-L", "Balcony left", "ECONOMY", "#43d17a", 240, 610, 4, 3, 30, 30, 0.45),
        ("BALC-C", "Balcony centre", "ECONOMY", "#43d17a", 380, 610, 6, 3, 30, 30, 0.5),
        ("BALC-R", "Balcony right", "ECONOMY", "#43d17a", 570, 610, 4, 3, 30, 30, 0.45),
    ]
    for sort_order, (code, name, tier, color, start_x, start_y, columns, rows, x_gap, y_gap, view) in enumerate(blocks):
        section = models.VenueSection(
            venue_id=venue.id, code=code, name=name, tier=tier, color=color,
            sort_order=sort_order, x=stage_x, y=stage_y,
        )
        db.add(section)
        db.flush()
        for row_index in range(rows):
            row_label = chr(ord("A") + row_index)
            if code == "ORCH-C":
                row_tier, row_multiplier = ("VIP", 2.0) if row_index < 2 else ("PREMIUM", 1.5) if row_index < 4 else ("REGULAR", 1.0)
            elif code.startswith("ORCH"):
                row_tier, row_multiplier = ("PREMIUM", 1.5) if row_index < 2 else ("REGULAR", 1.0) if row_index < 4 else ("ECONOMY", 0.8)
            elif code.startswith("MEZZ"):
                row_tier, row_multiplier = ("REGULAR", 1.0) if row_index < 2 else ("ECONOMY", 0.8)
            else:
                row_tier, row_multiplier = ("ECONOMY", 0.8)
            for column in range(columns):
                db.add(models.Seat(
                    section_id=section.id,
                    row_label=row_label,
                    seat_number=column + 1,
                    x=start_x + column * x_gap,
                    y=start_y + row_index * y_gap,
                    kind="seat",
                    view_score=round(max(0.25, view - row_index * 0.03), 2),
                    price_tier=row_tier,
                    price_multiplier=row_multiplier,
                ))

    accessible = models.VenueSection(
        venue_id=venue.id, code="ACC", name="Accessible", tier="ACCESSIBLE",
        color="#9aa4b2", sort_order=len(blocks), x=stage_x, y=stage_y,
    )
    db.add(accessible)
    db.flush()
    for index in range(2):
        db.add(models.Seat(
            section_id=accessible.id,
            row_label="W",
            seat_number=index + 1,
            x=345 + index * 60,
            y=195,
            kind="accessible",
            view_score=1.0,
            price_tier="ACCESSIBLE",
            price_multiplier=1.0,
        ))
    db.flush()


def ensure_venue(db: Session, name: str, address: str = "", layout_key: str = "conference") -> models.Venue:
    venue = db.scalar(select(models.Venue).where(models.Venue.name == name))
    if venue:
        return venue

    venue = models.Venue(name=name, address=address, layout_key=layout_key)
    db.add(venue)
    db.flush()

    if layout_key == "standing":
        return venue
    if layout_key == "theatre":
        _add_theatre_layout(db, venue)
    elif layout_key == "stadium":
        _add_stadium_layout(db, venue)
    elif layout_key == "comedy":
        _add_comedy_layout(db, venue)
    elif layout_key == "workshop":
        _add_straight_sections(db, venue, WORKSHOP_SECTIONS)
    else:
        _add_straight_sections(db, venue, CONFERENCE_SECTIONS)
    return venue


def price_cents_for(base_price: float, multiplier: float) -> int:
    # Round to the nearest â‚¹50 so tier prices stay tidy.
    cents = base_price * multiplier * 100
    return max(5000, int(round(cents / 5000)) * 5000)


def create_reserved_show(
    db: Session,
    event: models.Event | None,
    venue_name: str,
    starts_at: datetime,
    doors_at: datetime | None = None,
    layout_key: str = "theatre",
    address: str = "",
    force: bool = False,
    capacity: int | None = None,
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

    if layout_key == "standing":
        standing_capacity = capacity or 400
        show = models.Show(
            event_id=event.id,
            venue_id=venue.id,
            starts_at=starts_at,
            doors_at=doors_at or (starts_at - timedelta(hours=1)),
            booking_mode="general",
            capacity=standing_capacity,
            status="scheduled",
        )
        db.add(show)
        db.flush()
        event.seats_available = standing_capacity
        db.commit()
        db.refresh(show)
        return show

    seats = db.execute(
        select(models.Seat, models.VenueSection)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.VenueSection.venue_id == venue.id)
        .order_by(models.VenueSection.sort_order, models.Seat.row_label, models.Seat.seat_number)
    ).all()
    if not seats:
        raise HTTPException(status_code=400, detail="This venue has no seats")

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
            price_cents=price_cents_for(event.ticket_price, seat.price_multiplier or 1.0),
            status="available",
        ))

    event.seats_available = len(seats)
    db.commit()
    db.refresh(show)
    return show



