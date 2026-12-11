"""Reset the demo catalogue and seed one venue layout per event category.

Run from backend/:  .venv\\Scripts\\python.exe seed_seating.py

Accounts are preserved. Demo events, shows, seats, holds, bookings and tickets are
rebuilt so every event opens the party-first booking flow with the right layout:

- Party / Music  -> standing room, no seat map
- Conference / Workshop -> straight rows
- Theatre -> rectangular orchestra, mezzanine and balcony blocks
- Sports -> circular stadium bowl
- Comedy -> half-circle
"""

from datetime import datetime, timezone

from app import models
from app.database import Base, SessionLocal, engine
from app.security import hash_password
from app.services.venues import create_reserved_show

EVENTS = [
    {
        "code": "DJ-2026", "name": "Dj vibes", "venue": "Calistro",
        "address": "14 Bandra Lane, Mumbai", "category": "Party", "price": 1200,
        "layout": "standing", "capacity": 250,
        "shows": [(2026, 12, 18, 13, 30), (2026, 12, 18, 16, 30)],
    },
    {
        "code": "NEON-2026", "name": "Neon Nights Live", "venue": "Skyline Arena",
        "address": "88 Marina Drive, Mumbai", "category": "Music", "price": 1499,
        "layout": "standing", "capacity": 800,
        "shows": [(2026, 12, 31, 14, 0), (2026, 12, 31, 17, 0)],
    },
    {
        "code": "COMEDY-2027", "name": "Laugh Riot", "venue": "The Laugh Club",
        "address": "7 Linking Road, Mumbai", "category": "Comedy", "price": 700,
        "layout": "comedy",
        "shows": [(2027, 1, 20, 14, 30)],
    },
    {
        "code": "THEATRE-2027", "name": "The Last Act", "venue": "Prithvi Theatre",
        "address": "20 Janki Kutir, Mumbai", "category": "Theatre", "price": 900,
        "layout": "theatre",
        "shows": [(2027, 1, 28, 14, 0)],
    },
    {
        "code": "WORKSHOP-2027", "name": "Ceramics Lab", "venue": "Studio 7",
        "address": "3 Kala Ghoda, Mumbai", "category": "Workshop", "price": 1800,
        "layout": "workshop",
        "shows": [(2027, 2, 2, 5, 30)],
    },
    {
        "code": "CLOUD-2027", "name": "Cloud Native Summit", "venue": "Convention Centre",
        "address": "Bandra Kurla Complex, Mumbai", "category": "Conference", "price": 2500,
        "layout": "conference",
        "shows": [(2027, 2, 18, 3, 30)],
    },
    {
        "code": "AURORA-2027", "name": "Aurora Nights", "venue": "Grand Hall",
        "address": "12 Aurora Lane, Mumbai", "category": "Music", "price": 1500,
        "layout": "standing", "capacity": 500,
        "shows": [(2027, 3, 20, 13, 5), (2027, 3, 20, 16, 40), (2027, 3, 21, 13, 5)],
    },
    {
        "code": "SPORTS-2027", "name": "Mumbai Derby", "venue": "Wankhede Stadium",
        "address": "D Road, Churchgate, Mumbai", "category": "Sports", "price": 800,
        "layout": "stadium",
        "shows": [(2027, 4, 10, 14, 0)],
    },
]


def _show_time(parts: tuple[int, int, int, int, int]) -> datetime:
    year, month, day, hour, minute = parts
    return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)


DEMO_ACCOUNTS = (
    ("EventFlow Admin", "admin@eventflow.dev", "EventFlow2026!", "admin"),
    ("Demo User", "user@eventflow.dev", "UserFlow2026!", "user"),
)


def ensure_demo_accounts(db) -> None:
    """Create or restore the two demo logins without touching other accounts."""
    for name, email, password, role in DEMO_ACCOUNTS:
        user = db.query(models.User).filter(models.User.email == email).first()
        if user is None:
            db.add(
                models.User(
                    name=name,
                    email=email,
                    password_hash=hash_password(password),
                    role=role,
                )
            )
        else:
            user.name = name
            user.role = role
            user.password_hash = hash_password(password)
    db.commit()


def main():
    # The app creates the schema at startup; this keeps a standalone run safe too.
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Rebuild the demo catalogue. Users are deliberately kept.
        for model in (
            models.Ticket,
            models.BookingItem,
            models.Payment,
            models.SeatHoldItem,
            models.SeatHold,
            models.Booking,
            models.ShowSeat,
            models.Show,
            models.Seat,
            models.VenueSection,
            models.Venue,
            models.Event,
        ):
            db.query(model).delete()
        db.commit()

        ensure_demo_accounts(db)

        for definition in EVENTS:
            show_times = [_show_time(parts) for parts in definition["shows"]]
            event = models.Event(
                event_code=definition["code"],
                name=definition["name"],
                venue=definition["venue"],
                category=definition["category"],
                starts_at=show_times[0],
                ticket_price=float(definition["price"]),
                seats_available=0,
            )
            db.add(event)
            db.flush()

            for starts_at in show_times:
                create_reserved_show(
                    db,
                    event,
                    venue_name=definition["venue"],
                    starts_at=starts_at,
                    layout_key=definition["layout"],
                    address=definition["address"],
                    force=True,
                    capacity=definition.get("capacity"),
                )

            db.refresh(event)
            seat_word = "standing" if definition["layout"] == "standing" else f"{event.seats_available} seats"
            print(f"{event.name:24} {definition['layout']:9} {len(show_times)} show(s) · {seat_word}")

        print()
        print("Admin: admin@eventflow.dev / EventFlow2026!")
        print("User:  user@eventflow.dev / UserFlow2026!")
    finally:
        db.close()


if __name__ == "__main__":
    main()
