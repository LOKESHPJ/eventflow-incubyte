"""Seed a reserved-seating venue, a run of shows and demo accounts.

Run from backend/:  .venv\\Scripts\\python.exe seed_seating.py
Idempotent: existing venue, event, shows and seats are reused.
"""

from datetime import datetime, timedelta, timezone

from app import models
from app.database import Base, SessionLocal, engine
from app.security import hash_password
from app.services.venues import STANDARD_SECTIONS, create_reserved_show, ensure_venue, price_cents_for
from app.timeutils import as_utc

Base.metadata.create_all(bind=engine)

VENUE_NAME = "Grand Hall"
VENUE_ADDRESS = "12 Aurora Lane, Mumbai"
EVENT_CODE = "AURORA-2027"
EVENT_NAME = "Aurora Nights"

SHOW_SLOTS = [
    datetime(2027, 3, 20, 13, 5, tzinfo=timezone.utc),
    datetime(2027, 3, 20, 16, 40, tzinfo=timezone.utc),
    datetime(2027, 3, 21, 13, 5, tzinfo=timezone.utc),
    datetime(2027, 3, 21, 16, 40, tzinfo=timezone.utc),
    datetime(2027, 3, 22, 13, 5, tzinfo=timezone.utc),
    datetime(2027, 3, 22, 16, 40, tzinfo=timezone.utc),
]

PRICE_MULTIPLIERS = {code: multiplier for code, _, _, _, _, _, _, _, _, _, multiplier in STANDARD_SECTIONS}


def main():
    db = SessionLocal()
    try:
        venue = ensure_venue(db, VENUE_NAME, VENUE_ADDRESS)
        seats = (
            db.query(models.Seat, models.VenueSection)
            .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
            .filter(models.VenueSection.venue_id == venue.id)
            .all()
        )
        total_seats = len(seats)

        event = db.query(models.Event).filter_by(event_code=EVENT_CODE).first()
        if not event:
            event = models.Event(
                event_code=EVENT_CODE,
                name=EVENT_NAME,
                venue=VENUE_NAME,
                category="Music",
                starts_at=SHOW_SLOTS[0],
                ticket_price=1500.0,
                seats_available=total_seats,
            )
            db.add(event)
            db.flush()
        else:
            event.starts_at = SHOW_SLOTS[0]

        existing_shows = (
            db.query(models.Show)
            .filter_by(event_id=event.id, venue_id=venue.id)
            .order_by(models.Show.starts_at)
            .all()
        )
        if len(existing_shows) == 1 and as_utc(existing_shows[0].starts_at) not in {as_utc(slot) for slot in SHOW_SLOTS}:
            existing_shows[0].starts_at = SHOW_SLOTS[0]
            existing_shows[0].doors_at = SHOW_SLOTS[0] - timedelta(hours=1)
        shows_by_slot = {as_utc(show.starts_at): show for show in existing_shows}

        for start in SHOW_SLOTS:
            show = shows_by_slot.get(as_utc(start))
            if show:
                continue
            show = models.Show(
                event_id=event.id,
                venue_id=venue.id,
                starts_at=start,
                doors_at=start - timedelta(hours=1),
                booking_mode="reserved",
                capacity=total_seats,
                status="scheduled",
            )
            db.add(show)
            db.flush()
            shows_by_slot[as_utc(start)] = show
            for seat, section in seats:
                db.add(models.ShowSeat(
                    show_id=show.id,
                    seat_id=seat.id,
                    price_cents=price_cents_for(event.ticket_price, PRICE_MULTIPLIERS.get(section.code, 1.0)),
                    status="available",
                ))

        db.flush()

        # Keep tier prices consistent across every show, including the first seed.
        shows = db.query(models.Show).filter_by(event_id=event.id, venue_id=venue.id).all()
        for show in shows:
            for show_seat in show.show_seats:
                section = show_seat.seat.section
                show_seat.price_cents = price_cents_for(event.ticket_price, PRICE_MULTIPLIERS.get(section.code, 1.0))
            show.capacity = total_seats

        confirmed_tickets = sum(
            booking.tickets
            for booking in db.query(models.Booking).filter_by(event_id=event.id, status="confirmed").all()
        )
        event.seats_available = max(0, total_seats - confirmed_tickets)

        # Make every demo event use the party-first seat flow. Existing general-admission
        # bookings are preserved as history; force=True is only used by this local seed.
        for other in db.query(models.Event).order_by(models.Event.starts_at).all():
            if other.shows:
                continue
            create_reserved_show(
                db,
                other,
                venue_name=other.venue or VENUE_NAME,
                starts_at=other.starts_at,
                layout_key="grand-hall",
                address="",
                force=True,
            )
            print(f"Reserved seating added: {other.name} / {other.venue}")

        if db.query(models.User).count() == 0:
            db.add(models.User(name="EventFlow Admin", email="admin@eventflow.dev", password_hash=hash_password("EventFlow2026!"), role="admin"))
            db.add(models.User(name="Demo User", email="user@eventflow.dev", password_hash=hash_password("UserFlow2026!"), role="user"))

        db.commit()
        print(f"Venue: {venue.name} ({total_seats} seats)")
        print(f"Event: {event.name} / {event.event_code}")
        print(f"Shows: {len(shows)}")
        for show in sorted(shows, key=lambda item: item.starts_at):
            print(f"  #{show.id} {show.starts_at.isoformat()} ({show.booking_mode})")
        print("Admin: admin@eventflow.dev / EventFlow2026!")
        print("User:  user@eventflow.dev / UserFlow2026!")
    finally:
        db.close()


if __name__ == "__main__":
    main()
