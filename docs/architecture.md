# Architecture

EventFlow is a small full-stack system with a deliberate separation between the browser client,
the HTTP API and the relational database. The design favours a few well-tested rules over
infrastructure the kata does not need.

## System context

```mermaid
flowchart LR
    U[User / Admin] -->|HTTPS, JWT| SPA[React SPA<br/>Vite + Tailwind]
    SPA -->|JSON /api| API[FastAPI service]
    API -->|SQLAlchemy 2| DB[(PostgreSQL<br/>or SQLite)]
    API -->|OpenAPI| DOCS[/docs and /redoc/]
    CI[GitHub Actions] -->|pytest + vitest| API
    CI -->|build| SPA
```

## Backend layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| HTTP / routing | `backend/app/main.py` | Status codes, request validation, response models |
| Authorization | `backend/app/dependencies.py` | Decode JWT, load the user, enforce admin role |
| Domain rules | route handlers + SQLAlchemy expressions | Seat arithmetic, ownership, start-time checks |
| Persistence | `backend/app/models.py`, `database.py` | Tables, relationships, engine and session lifecycle |
| Contracts | `backend/app/schemas.py` | Pydantic input/output models and UTC serialization |
| Security | `backend/app/security.py` | Argon2 hashing and signed JWTs |
| Configuration | `backend/app/config.py` | Environment and `.env` loading |

The dependency functions keep authentication policy out of handlers. Handlers stay small enough to
read top-to-bottom and are exercised by the API suite.

## Data model

```mermaid
erDiagram
    USER ||--o{ BOOKING : makes
    EVENT ||--o{ BOOKING : receives

    USER {
        int id PK
        string name
        string email UK
        string password_hash
        string role
    }
    EVENT {
        int id PK
        string event_code UK
        string name
        string venue
        string category
        datetime starts_at
        float ticket_price
        int seats_available
    }
    BOOKING {
        int id PK
        int user_id FK
        int event_id FK
        int tickets
        float total_price
        datetime booked_at
        string status
    }
```

`Booking.total_price` is a snapshot, not a derived column: changing an event price later must not
rewrite historical bookings. Deleting an event with bookings is rejected for the same reason.

## Booking sequence

```mermaid
sequenceDiagram
    actor User
    participant SPA
    participant API
    participant DB

    User->>SPA: Choose tickets and confirm
    SPA->>API: POST /api/events/{id}/book {tickets}
    API->>DB: Load event
    API->>API: Reject past event
    API->>DB: UPDATE events SET seats = seats - n<br/>WHERE id = ? AND seats >= n
    alt rowcount = 1
        API->>DB: INSERT booking (price snapshot, confirmed)
        API-->>SPA: 201 booking
        SPA-->>User: Confirmation and refreshed availability
    else rowcount = 0
        API->>DB: ROLLBACK
        API-->>SPA: 409 Not enough seats
    end
```

The conditional `UPDATE` is the concurrency control. Two requests competing for the last seat
cannot both succeed, even without an application-level lock.

## Authentication and roles

```mermaid
sequenceDiagram
    actor User
    participant SPA
    participant API
    participant DB

    User->>SPA: Email + password
    SPA->>API: POST /api/auth/login
    API->>DB: Load user by email
    API->>API: Verify Argon2 hash
    API-->>SPA: JWT (sub, iat, exp)
    SPA->>SPA: Store token + profile
    SPA->>API: GET /api/auth/me (Bearer)
    API->>API: Decode, load user, return role
    API-->>SPA: Profile drives admin-only navigation
```

Every event, booking and profile route depends on `current_user`. Admin operations add
`admin_user`, which raises `403` for normal users. The token is a signed HS256 JWT with a
configurable lifetime; there are no server-side sessions.

## Key decisions

| Decision | Why | Trade-off |
| --- | --- | --- |
| Conditional `UPDATE` for seats | Correct under concurrency without locks | Requires checking `rowcount` |
| Price snapshot on booking | Historical totals stay true | Duplicate data by design |
| Return UTC-aware timestamps | SQLite drops tzinfo; clients render local time | All API consumers must treat values as UTC |
| Role in the user row | Simple provisioning for the kata | No fine-grained permissions |
| SQLite locally, PostgreSQL in Compose | Fast feedback; production-like option | SQLite has weaker concurrency guarantees |
| Single SPA bundle, no router | Small surface, no deep links needed | Browser back does not switch tabs |
| Vite preview for local demo | Serves the production build | Not a hardened static host |

## Quality attributes

- **Correctness:** 32 backend tests cover every business rule; 99% line coverage.
- **Security:** Argon2 hashing, JWT expiry, admin guards, ownership checks, CORS allow-list,
  `nosniff`, `DENY` framing and a strict referrer policy.
- **Observability:** `/health` (liveness), `/ready` (database probe), request IDs echoed in
  `X-Request-ID`, and one structured timing log line per request.
- **Accessibility:** labelled inputs, dialog roles, Escape-to-close, focus-visible rings and a
  skip link.
- **Operability:** `.env` configuration, Docker Compose for PostgreSQL, CI for both stacks and a
  documented local runbook.

## Future work

- Alembic migrations instead of `Base.metadata.create_all` for schema evolution.
- Refresh tokens and revocation for longer sessions.
- Pagination and sorting for large event catalogues.
- Rate limiting on authentication endpoints.
- A hardened static host/CDN and managed PostgreSQL for a public deployment.
