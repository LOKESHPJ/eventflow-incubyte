from datetime import datetime, timedelta, timezone

def register(client, email="person@example.com"):
    r = client.post("/api/auth/register", json={"name":"Test Person","email":email,"password":"password123"})
    assert r.status_code == 201
    return r.json()["access_token"]

def auth(token):
    return {"Authorization": f"Bearer {token}"}

def make_admin(client):
    from app.database import SessionLocal
    from app.models import User
    token = register(client, "admin@example.com")
    with SessionLocal() as db:
        user = db.query(User).filter_by(email="admin@example.com").one()
        user.role = "admin"; db.commit()
    return token

def event_payload(code="EVT-101", seats=5):
    return {"event_code":code,"name":"Cloud Summit","venue":"Chennai Trade Centre","category":"conference",
            "starts_at":(datetime.now(timezone.utc)+timedelta(days=30)).isoformat(),
            "ticket_price":500.0,"seats_available":seats}

def test_health(client):
    assert client.get("/health").json()["status"] == "ok"

def test_root_endpoint_advertises_the_api_docs(client):
    body = client.get("/").json()
    assert body["service"] == "eventflow-api"
    assert body["docs"] == "/docs"

def test_readiness_endpoint_checks_the_database(client):
    response = client.get("/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "ok"}

def test_operational_headers_and_request_id(client):
    response = client.get("/health", headers={"X-Request-ID": "test-request-123"})
    assert response.headers["X-Request-ID"] == "test-request-123"
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"

def test_register_and_login(client):
    register(client)
    response = client.post("/api/auth/login", json={"email":"person@example.com","password":"password123"})
    assert response.status_code == 200
    assert response.json()["access_token"]

def test_duplicate_email_rejected(client):
    register(client)
    response = client.post("/api/auth/register", json={"name":"Again","email":"person@example.com","password":"password123"})
    assert response.status_code == 409

def test_login_with_wrong_password_is_rejected(client):
    register(client)
    response = client.post("/api/auth/login", json={"email":"person@example.com","password":"wrong-password"})
    assert response.status_code == 401

def test_short_password_is_rejected(client):
    response = client.post("/api/auth/register", json={"name":"Short","email":"short@example.com","password":"short"})
    assert response.status_code == 422

# --- Event management -------------------------------------------------------

def test_current_user_endpoint_returns_profile(client):
    token = register(client)
    response = client.get("/api/auth/me", headers=auth(token))
    assert response.status_code == 200
    assert response.json()["email"] == "person@example.com"
    assert response.json()["role"] == "user"

def test_profile_requires_authentication(client):
    assert client.get("/api/auth/me").status_code == 401

def test_admin_can_create_event_and_duplicate_code_rejected(client):
    token = make_admin(client)
    first = client.post("/api/events", json=event_payload(), headers=auth(token))
    assert first.status_code == 201
    duplicate = client.post("/api/events", json=event_payload(), headers=auth(token))
    assert duplicate.status_code == 409

def test_user_cannot_create_event(client):
    token = register(client)
    assert client.post("/api/events", json=event_payload(), headers=auth(token)).status_code == 403

def test_add_seats_is_admin_only_and_validates_input(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=5), headers=auth(admin)).json()

    assert client.post(f"/api/events/{event['id']}/add-seats", json={"seats":5}, headers=auth(user)).status_code == 403
    updated = client.post(f"/api/events/{event['id']}/add-seats", json={"seats":5}, headers=auth(admin))
    assert updated.status_code == 200 and updated.json()["seats_available"] == 10
    assert client.post(f"/api/events/{event['id']}/add-seats", json={"seats":0}, headers=auth(admin)).status_code == 422

def test_update_event_and_reject_duplicate_code(client):
    admin = make_admin(client)
    first = client.post("/api/events", json=event_payload("EVT-001"), headers=auth(admin)).json()
    second = client.post("/api/events", json=event_payload("EVT-002"), headers=auth(admin)).json()

    rename = client.put(f"/api/events/{second['id']}", json={**event_payload("EVT-002"), "name":"Renamed Summit"}, headers=auth(admin))
    assert rename.status_code == 200 and rename.json()["name"] == "Renamed Summit"

    duplicate = client.put(f"/api/events/{second['id']}", json=event_payload("EVT-001"), headers=auth(admin))
    assert duplicate.status_code == 409
    assert client.get("/api/events", headers=auth(admin)).json()[1]["event_code"] == "EVT-002"

def test_delete_event_requires_admin(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(), headers=auth(admin)).json()

    assert client.delete(f"/api/events/{event['id']}", headers=auth(user)).status_code == 403
    assert client.delete(f"/api/events/{event['id']}", headers=auth(admin)).status_code == 204
    assert client.get("/api/events", headers=auth(admin)).json() == []

def test_delete_event_without_bookings_succeeds(client):
    admin = make_admin(client)
    client.post("/api/events", json=event_payload(), headers=auth(admin))
    spare = client.post("/api/events", json=event_payload("EVT-202"), headers=auth(admin)).json()

    assert client.delete(f"/api/events/{spare['id']}", headers=auth(admin)).status_code == 204
    assert len(client.get("/api/events", headers=auth(admin)).json()) == 1

def test_event_list_excludes_past_events(client):
    admin = make_admin(client)
    past = event_payload("PAST-1")
    past["starts_at"] = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    client.post("/api/events", json=past, headers=auth(admin))
    client.post("/api/events", json=event_payload("FUTURE-1"), headers=auth(admin))

    events = client.get("/api/events", headers=auth(admin)).json()
    assert [event["event_code"] for event in events] == ["FUTURE-1"]

# --- Search and filters -----------------------------------------------------

def test_events_require_authentication(client):
    assert client.get("/api/events").status_code == 401

def test_search_requires_authentication(client):
    assert client.get("/api/events/search").status_code == 401

def test_search_filters_by_text_venue_category_price_and_date(client):
    admin = make_admin(client)
    soon = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    later = (datetime.now(timezone.utc) + timedelta(days=60)).isoformat()
    client.post("/api/events", json={**event_payload("CLOUD-1"), "name":"Cloud Summit", "venue":"Chennai Trade Centre",
                                     "category":"conference", "ticket_price":500.0, "starts_at":soon}, headers=auth(admin))
    client.post("/api/events", json={**event_payload("ROCK-1"), "name":"Rock Night", "venue":"Mumbai Arena",
                                     "category":"concert", "ticket_price":1500.0, "starts_at":later}, headers=auth(admin))
    headers = auth(admin)

    def codes(params):
        return [event["event_code"] for event in client.get("/api/events/search", params=params, headers=headers).json()]

    assert codes({"q":"cloud"}) == ["CLOUD-1"]
    assert codes({"venue":"Mumbai"}) == ["ROCK-1"]
    assert codes({"category":"conference"}) == ["CLOUD-1"]
    assert codes({"min_price":1000}) == ["ROCK-1"]
    assert codes({"max_price":1000}) == ["CLOUD-1"]
    assert codes({"start":(datetime.now(timezone.utc) + timedelta(days=45)).isoformat()}) == ["ROCK-1"]
    assert codes({"end":(datetime.now(timezone.utc) + timedelta(days=45)).isoformat()}) == ["CLOUD-1"]

# --- Booking rules ----------------------------------------------------------

def test_booking_reduces_seats_and_snapshots_price(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=4), headers=auth(admin)).json()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets":2}, headers=auth(user))
    assert booking.status_code == 201
    assert booking.json()["total_price"] == 1000
    refreshed = client.get("/api/events", headers=auth(user)).json()[0]
    assert refreshed["seats_available"] == 2

def test_overbooking_does_not_change_seats(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=1), headers=auth(admin)).json()
    response = client.post(f"/api/events/{event['id']}/book", json={"tickets":2}, headers=auth(user))
    assert response.status_code == 409
    assert client.get("/api/events", headers=auth(user)).json()[0]["seats_available"] == 1

def test_ticket_count_must_be_a_positive_whole_number(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=5), headers=auth(admin)).json()

    for tickets in (0, -2, 1.5):
        response = client.post(f"/api/events/{event['id']}/book", json={"tickets":tickets}, headers=auth(user))
        assert response.status_code == 422, tickets

    assert client.get("/api/events", headers=auth(user)).json()[0]["seats_available"] == 5

def test_past_event_cannot_be_booked(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    payload = event_payload("PAST-2")
    payload["starts_at"] = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    event = client.post("/api/events", json=payload, headers=auth(admin)).json()

    assert client.post(f"/api/events/{event['id']}/book", json={"tickets":1}, headers=auth(user)).status_code == 400

def test_my_bookings_are_scoped_to_the_logged_in_user(client):
    admin = make_admin(client)
    alice = register(client, "alice@example.com")
    bob = register(client, "bob@example.com")
    event = client.post("/api/events", json=event_payload(seats=5), headers=auth(admin)).json()
    client.post(f"/api/events/{event['id']}/book", json={"tickets":2}, headers=auth(alice))
    client.post(f"/api/events/{event['id']}/book", json={"tickets":1}, headers=auth(bob))

    alice_bookings = client.get("/api/bookings/me", headers=auth(alice)).json()
    bob_bookings = client.get("/api/bookings/me", headers=auth(bob)).json()
    assert [b["tickets"] for b in alice_bookings] == [2]
    assert [b["tickets"] for b in bob_bookings] == [1]

def test_delete_event_with_booking_history_is_rejected(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=3), headers=auth(admin)).json()
    client.post(f"/api/events/{event['id']}/book", json={"tickets":1}, headers=auth(user))

    assert client.delete(f"/api/events/{event['id']}", headers=auth(admin)).status_code == 409
    assert len(client.get("/api/events", headers=auth(admin)).json()) == 1

def test_bookings_require_authentication(client):
    assert client.get("/api/bookings/me").status_code == 401

def test_cancel_restores_seats_and_cannot_cancel_twice(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=3), headers=auth(admin)).json()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets":2}, headers=auth(user)).json()
    cancelled = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth(user))
    assert cancelled.status_code == 200 and cancelled.json()["status"] == "cancelled"
    again = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth(user))
    assert again.status_code == 409
    assert client.get("/api/events", headers=auth(user)).json()[0]["seats_available"] == 3

def test_other_user_cannot_cancel_booking(client):
    admin = make_admin(client)
    owner = register(client, "owner@example.com")
    stranger = register(client, "stranger@example.com")
    event = client.post("/api/events", json=event_payload(), headers=auth(admin)).json()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets":1}, headers=auth(owner)).json()
    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth(stranger))
    assert response.status_code == 403

# --- Authentication and authorization ---------------------------------------

def test_cannot_cancel_after_event_has_started(client):
    from app.database import SessionLocal
    from app.models import Event

    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=3), headers=auth(admin)).json()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets":1}, headers=auth(user)).json()

    with SessionLocal() as db:
        stored = db.get(Event, event["id"])
        stored.starts_at = datetime.now(timezone.utc) - timedelta(hours=1)
        db.commit()

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth(user))
    assert response.status_code == 400

def test_booking_details_include_event_name_and_start_time(client):
    admin = make_admin(client)
    user = register(client, "buyer@example.com")
    event = client.post("/api/events", json=event_payload(seats=3), headers=auth(admin)).json()
    client.post(f"/api/events/{event['id']}/book", json={"tickets":1}, headers=auth(user))

    booking = client.get("/api/bookings/me", headers=auth(user)).json()[0]
    assert booking["event_name"] == "Cloud Summit"
    assert booking["event_starts_at"] is not None
    assert booking["event_starts_at"].endswith(("+00:00", "Z"))
    assert booking["booked_at"].endswith(("+00:00", "Z"))

def test_event_timestamps_are_utc_aware(client):
    admin = make_admin(client)
    client.post("/api/events", json=event_payload(), headers=auth(admin))

    events = client.get("/api/events", headers=auth(admin)).json()
    assert events[0]["starts_at"].endswith(("+00:00", "Z"))
