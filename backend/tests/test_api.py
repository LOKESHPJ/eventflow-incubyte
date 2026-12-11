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
