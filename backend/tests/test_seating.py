from datetime import datetime, timedelta, timezone

import pytest

from app.database import SessionLocal
from app.models import Event, Payment, Seat, Show, ShowSeat, User, Venue, VenueSection


def register(client, email="person@example.com", name="Person"):
    response = client.post("/api/auth/register", json={"name": name, "email": email, "password": "password123"})
    assert response.status_code == 201, response.text
    return response.json()["access_token"]


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def make_admin(client, email="admin@example.com"):
    token = register(client, email, "Admin")
    with SessionLocal() as db:
        user = db.query(User).filter_by(email=email).one()
        user.role = "admin"
        db.commit()
    return token


def event_payload(code="SEAT-1", seats=20):
    return {
        "event_code": code,
        "name": "Aurora Nights",
        "venue": "Grand Hall",
        "category": "Music",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "ticket_price": 1500.0,
        "seats_available": seats,
    }


def reserved_show(client, admin_token, seats=12, code="SEAT-1"):
    event = client.post("/api/events", json=event_payload(code, seats), headers=auth(admin_token)).json()
    with SessionLocal() as db:
        venue = Venue(name=f"Hall {code}", address="Test", layout_key="test")
        db.add(venue)
        db.flush()
        section = VenueSection(venue_id=venue.id, name="VIP", code="VIP", tier="VIP", color="#d8ff6a", sort_order=1, x=100, y=100)
        db.add(section)
        db.flush()
        show = Show(
            event_id=event["id"],
            venue_id=venue.id,
            starts_at=datetime.now(timezone.utc) + timedelta(days=30),
            booking_mode="reserved",
            capacity=seats,
            status="scheduled",
        )
        db.add(show)
        db.flush()
        show_seats = []
        for number in range(1, seats + 1):
            seat = Seat(section_id=section.id, row_label="A", seat_number=number, x=100 + number * 20, y=120, kind="seat", view_score=0.9)
            db.add(seat)
            db.flush()
            show_seat = ShowSeat(show_id=show.id, seat_id=seat.id, price_cents=150000, status="available")
            db.add(show_seat)
            db.flush()
            show_seats.append(show_seat.id)
        db.commit()
        return event, show.id, show_seats


def create_hold(client, token, show_id, seat_ids):
    return client.post(f"/api/shows/{show_id}/holds", json={"seat_ids": seat_ids}, headers=auth(token))


def test_seatmap_lists_sections_and_available_seats(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event, show_id, seat_ids = reserved_show(client, admin)

    assert client.get(f"/api/shows/{show_id}/seatmap").status_code == 401
    response = client.get(f"/api/shows/{show_id}/seatmap", headers=auth(user))
    assert response.status_code == 200
    body = response.json()
    assert body["show"]["event_id"] == event["id"]
    assert body["show"]["booking_mode"] == "reserved"
    assert len(body["sections"]) == 1
    assert len(body["seats"]) == 12
    assert body["seats"][0]["status"] == "available"
    assert body["seats"][0]["price_cents"] == 150000
    assert body["seats"][0]["seat_label"].startswith("VIP-A")


def test_hold_seats_and_other_user_cannot_take_them(client):
    admin = make_admin(client)
    first = register(client, "first@example.com")
    second = register(client, "second@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    response = create_hold(client, first, show_id, seat_ids[:2])
    assert response.status_code == 201, response.text
    hold = response.json()
    assert hold["status"] == "active"
    assert len(hold["seats"]) == 2
    assert hold["total_cents"] == 300000

    conflict = create_hold(client, second, show_id, seat_ids[1:3])
    assert conflict.status_code == 409
    assert "no longer available" in conflict.json()["detail"]

    seatmap = client.get(f"/api/shows/{show_id}/seatmap", headers=auth(first)).json()
    statuses = {seat["id"]: seat["status"] for seat in seatmap["seats"]}
    assert statuses[seat_ids[0]] == "held"
    assert statuses[seat_ids[1]] == "held"
    assert statuses[seat_ids[2]] == "available"


def test_duplicate_and_invalid_seats_are_rejected(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    assert create_hold(client, user, show_id, [seat_ids[0], seat_ids[0]]).status_code == 400
    assert create_hold(client, user, show_id, [999999]).status_code == 404
    assert create_hold(client, user, show_id, []).status_code == 422


def test_expired_hold_releases_seats_on_read(client):
    admin = make_admin(client)
    first = register(client, "first@example.com")
    second = register(client, "second@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, first, show_id, seat_ids[:2]).json()
    with SessionLocal() as db:
        stored = db.get(__import__("app.models", fromlist=["SeatHold"]).SeatHold, hold["id"])
        stored.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()

    seatmap = client.get(f"/api/shows/{show_id}/seatmap", headers=auth(second)).json()
    statuses = {seat["id"]: seat["status"] for seat in seatmap["seats"]}
    assert statuses[seat_ids[0]] == "available"
    assert statuses[seat_ids[1]] == "available"

    retry = create_hold(client, second, show_id, seat_ids[:2])
    assert retry.status_code == 201


def test_confirm_creates_booking_items_tickets_and_decrements_event(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, user, show_id, seat_ids[:2]).json()
    response = client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(user))
    assert response.status_code == 200, response.text
    detail = response.json()
    assert detail["tickets"] == 2
    assert detail["total_price"] == 3000
    assert len(detail["items"]) == 2
    assert all(item["ticket_code"] for item in detail["items"])
    assert detail["reference"].startswith("EF-")

    # Confirmation is idempotent.
    again = client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(user))
    assert again.status_code == 200
    assert again.json()["id"] == detail["id"]

    with SessionLocal() as db:
        assert db.get(Event, event["id"]).seats_available == 10
        booked = db.query(ShowSeat).filter(ShowSeat.show_id == show_id, ShowSeat.status == "booked").count()
        assert booked == 2

    ticket = client.get(f"/api/tickets/{detail['items'][0]['ticket_code']}", headers=auth(user))
    assert ticket.status_code == 200
    assert ticket.json()["seat_label"].startswith("VIP-A")


def test_failed_checkout_releases_seats(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, user, show_id, seat_ids[:2]).json()
    released = client.delete(f"/api/holds/{hold['id']}", headers=auth(user))
    assert released.status_code == 200
    assert released.json()["status"] == "released"

    confirm = client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(user))
    assert confirm.status_code == 409

    seatmap = client.get(f"/api/shows/{show_id}/seatmap", headers=auth(user)).json()
    statuses = {seat["id"]: seat["status"] for seat in seatmap["seats"]}
    assert statuses[seat_ids[0]] == "available"


def test_reserved_booking_cancel_releases_seats_and_tickets(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, user, show_id, seat_ids[:2]).json()
    booking = client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(user)).json()
    cancelled = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth(user))
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    seatmap = client.get(f"/api/shows/{show_id}/seatmap", headers=auth(user)).json()
    statuses = {seat["id"]: seat["status"] for seat in seatmap["seats"]}
    assert statuses[seat_ids[0]] == "available"
    assert statuses[seat_ids[1]] == "available"


def test_recommendation_returns_consecutive_group_with_price(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    _, show_id, _ = reserved_show(client, admin)

    response = client.get(f"/api/shows/{show_id}/recommendations?tickets=3", headers=auth(user))
    assert response.status_code == 200, response.text
    body = response.json()
    assert len(body["seat_ids"]) == 3
    assert body["total_cents"] == 450000
    assert "consecutive" in body["reason"].lower()
    assert len(body["labels"]) == 3


def test_general_admission_still_works_and_reserved_rejects_legacy_book(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")

    general = client.post("/api/events", json=event_payload("GA-1", 5), headers=auth(admin)).json()
    booked = client.post(f"/api/events/{general['id']}/book", json={"tickets": 2}, headers=auth(user))
    assert booked.status_code == 201
    assert booked.json()["total_price"] == 3000

    reserved_event, _, _ = reserved_show(client, admin, seats=4, code="SEAT-2")
    blocked = client.post(f"/api/events/{reserved_event['id']}/book", json={"tickets": 1}, headers=auth(user))
    assert blocked.status_code == 409
    assert "reserved seating" in blocked.json()["detail"]


def test_booking_details_are_owner_only(client):
    admin = make_admin(client)
    owner = register(client, "owner@example.com")
    stranger = register(client, "stranger@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, owner, show_id, seat_ids[:1]).json()
    booking = client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(owner)).json()

    assert client.get(f"/api/bookings/{booking['id']}", headers=auth(stranger)).status_code == 403
    assert client.get(f"/api/bookings/{booking['id']}", headers=auth(owner)).status_code == 200


def test_cannot_confirm_another_users_hold(client):
    admin = make_admin(client)
    owner = register(client, "owner@example.com")
    stranger = register(client, "stranger@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, owner, show_id, seat_ids[:1]).json()
    assert client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(stranger)).status_code == 403


def test_tickets_are_owner_only(client):
    admin = make_admin(client)
    owner = register(client, "owner@example.com")
    stranger = register(client, "stranger@example.com")
    _, show_id, seat_ids = reserved_show(client, admin)

    hold = create_hold(client, owner, show_id, seat_ids[:1]).json()
    booking = client.post(f"/api/holds/{hold['id']}/confirm", headers=auth(owner)).json()
    code = booking["items"][0]["ticket_code"]

    assert client.get(f"/api/tickets/{code}", headers=auth(stranger)).status_code == 403
    assert client.get(f"/api/tickets/{code}", headers=auth(owner)).status_code == 200


def test_admin_publishes_reserved_show_with_a_full_layout(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload("LAYOUT-1", 0), headers=auth(admin)).json()
    payload = {
        "venue_name": "New Grand Hall",
        "address": "42 Test Avenue",
        "layout_key": "conference",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
    }

    assert client.post(f"/api/events/{event['id']}/shows", json=payload, headers=auth(user)).status_code == 403
    response = client.post(f"/api/events/{event['id']}/shows", json=payload, headers=auth(admin))
    assert response.status_code == 201, response.text
    show = response.json()
    assert show["booking_mode"] == "reserved"
    assert show["capacity"] == 144
    assert show["available_seats"] == 144

    listed = client.get("/api/events", headers=auth(user)).json()
    assert next(item for item in listed if item["id"] == event["id"])["reserved_seating"] is True

    seatmap = client.get(f"/api/shows/{show['id']}/seatmap", headers=auth(user))
    assert seatmap.status_code == 200
    assert len(seatmap.json()["seats"]) == 144
    assert {seat["tier"] for seat in seatmap.json()["seats"]} == {"VIP", "PREMIUM", "REGULAR", "ACCESSIBLE"}

    duplicate = client.post(f"/api/events/{event['id']}/shows", json=payload, headers=auth(admin))
    assert duplicate.status_code == 409

    blocked = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=auth(user))
    assert blocked.status_code == 409


def test_unknown_layout_is_rejected(client):
    admin = make_admin(client)
    event = client.post("/api/events", json=event_payload("LAYOUT-2", 0), headers=auth(admin)).json()
    payload = {
        "venue_name": "Odd Hall",
        "layout_key": "moon-base",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
    }
    assert client.post(f"/api/events/{event['id']}/shows", json=payload, headers=auth(admin)).status_code == 400


def test_smart_match_preferences_explain_and_rank_seats(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload("SMART-1", 0), headers=auth(admin)).json()
    show = client.post(
        f"/api/events/{event['id']}/shows",
        json={
            "venue_name": "Smart Hall",
            "layout_key": "conference",
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
        },
        headers=auth(admin),
    ).json()

    def recommend(preference: str, tickets: int = 2):
        return client.get(
            f"/api/shows/{show['id']}/recommendations?tickets={tickets}&preference={preference}",
            headers=auth(user),
        )

    together = recommend("together").json()
    budget = recommend("budget").json()
    view = recommend("view").json()
    aisle = recommend("aisle").json()
    accessible = recommend("accessible").json()

    assert len(together["seat_ids"]) == 2
    assert budget["total_cents"] <= together["total_cents"]
    assert "view" in view["reason"].lower()
    assert "aisle" in aisle["reason"].lower()
    assert accessible["tier"] == "ACCESSIBLE"
    assert all(label.startswith("ACC-W") for label in accessible["labels"])
    assert together["preference"] == "together"
    assert recommend("moon-base").status_code == 400


@pytest.mark.parametrize(
    "layout, expected_seats, expected_tiers",
    [
        ("theatre", 228, {"VIP", "PREMIUM", "REGULAR", "ECONOMY", "ACCESSIBLE"}),
        ("conference", 144, {"VIP", "PREMIUM", "REGULAR", "ACCESSIBLE"}),
        ("workshop", 70, {"VIP", "REGULAR", "ACCESSIBLE"}),
        ("stadium", 196, {"VIP", "PREMIUM", "REGULAR", "ACCESSIBLE"}),
        ("comedy", 66, {"VIP", "PREMIUM", "ACCESSIBLE"}),
    ],
)
def test_seated_layouts_create_the_expected_map(client, layout, expected_seats, expected_tiers):
    admin = make_admin(client, f"admin-{layout}@example.com")
    user = register(client, f"buyer-{layout}@example.com")
    event = client.post("/api/events", json=event_payload(f"LAYOUT-{layout.upper()}", 0), headers=auth(admin)).json()
    show = client.post(
        f"/api/events/{event['id']}/shows",
        json={
            "venue_name": f"{layout} venue",
            "layout_key": layout,
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
        },
        headers=auth(admin),
    )
    assert show.status_code == 201, show.text
    body = show.json()
    assert body["booking_mode"] == "reserved"
    assert body["capacity"] == expected_seats

    seatmap = client.get(f"/api/shows/{body['id']}/seatmap", headers=auth(user))
    assert seatmap.status_code == 200
    payload = seatmap.json()
    assert payload["layout_key"] == layout
    assert len(payload["seats"]) == expected_seats
    assert {seat["tier"] for seat in payload["seats"]} == expected_tiers
    assert all(seat["seat_label"] for seat in payload["seats"])


def test_standing_room_has_no_seat_map_and_books_general_admission(client):
    admin = make_admin(client, "standing-admin@example.com")
    user = register(client, "standing-buyer@example.com")
    event = client.post("/api/events", json=event_payload("STANDING-1", 0), headers=auth(admin)).json()
    show = client.post(
        f"/api/events/{event['id']}/shows",
        json={
            "venue_name": "Standing Room",
            "layout_key": "standing",
            "capacity": 300,
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
        },
        headers=auth(admin),
    )
    assert show.status_code == 201, show.text
    body = show.json()
    assert body["booking_mode"] == "general"
    assert body["capacity"] == 300
    assert body["available_seats"] == 300
    assert body["min_price_cents"] == 150000

    seatmap = client.get(f"/api/shows/{body['id']}/seatmap", headers=auth(user))
    assert seatmap.status_code == 200
    assert seatmap.json()["layout_key"] == "standing"
    assert seatmap.json()["seats"] == []

    booked = client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=auth(user))
    assert booked.status_code == 201, booked.text
    with SessionLocal() as db:
        assert db.get(Event, event["id"]).seats_available == 298
        assert db.query(Payment).filter_by(booking_id=booked.json()["id"]).count() == 1

    listed = client.get("/api/events", headers=auth(user)).json()
    item = next(entry for entry in listed if entry["id"] == event["id"])
    assert item["reserved_seating"] is False
    assert item["seats_available"] == 298




def test_admin_overview_is_admin_only_and_includes_payments(client):
    admin = make_admin(client, "overview-admin@example.com")
    user = register(client, "overview-buyer@example.com")
    event = client.post("/api/events", json=event_payload("OVERVIEW-1", 5), headers=auth(admin)).json()
    booked = client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=auth(user))
    assert booked.status_code == 201

    assert client.get("/api/admin/overview", headers=auth(user)).status_code == 403
    response = client.get("/api/admin/overview", headers=auth(admin))
    assert response.status_code == 200
    body = response.json()
    assert body["stats"]["events"] >= 1
    assert body["stats"]["bookings"] >= 1
    assert body["stats"]["revenue_cents"] >= 300000
    assert body["recent_bookings"][0]["event_name"] == "Aurora Nights"
    assert body["payments"][0]["reference"].startswith("SIM-")
    assert body["payments"][0]["status"] == "succeeded"
