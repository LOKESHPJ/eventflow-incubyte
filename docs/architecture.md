# Architecture

EventFlow is a full-stack ticketing product with a deliberate separation between the browser client,
the HTTP API and the relational database. The design keeps the domain rules explicit: reserved seats
are held, priced by tier and converted into one ticket per seat, while general-admission events use a
simple ticket count. Payments are simulated.

## System context

```mermaid
flowchart LR
    U[User / Admin] -->|HTTPS, JWT| SPA[React 19 SPA<br/>Vite + React Router]
    SPA -->|JSON /api| API[FastAPI service]
    API --> AUTH[Auth + role guards]
    API --> EVENTS[Events + search]
    API --> SEATING[Seating, holds, tickets]
    API --> PAY[Simulated payments]
    API --> ADMIN[Admin control room]
    AUTH --> DB[(PostgreSQL<br/>or SQLite)]
    EVENTS --> DB
    SEATING --> DB
    PAY --> DB
    ADMIN --> DB
    API -->|same-origin| STATIC[Built SPA<br/>static assets]
    CI[GitHub Actions] -->|pytest + vitest + build| API
```

In production the same FastAPI process serves the API and the built SPA, so the browser, assets and
JSON calls share one origin. React Router supplies real URLs for discover, event detail, booking,
bookings, booking details and the admin workspace; unknown non-API paths fall back to `index.html`.

## Backend layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| HTTP / routing | `backend/app/main.py`, `routers/` | Status codes, validation, response models, SPA fallback |
| Authorization | `backend/app/dependencies.py` | Decode JWT, load the user, enforce admin role |
| Domain rules | `routers/` and `services/` | Seat arithmetic, holds, pricing tiers, ownership, start-time checks |
| Venue layouts | `backend/app/services/venues.py` | Theatre blocks, stadium bowl, comedy arc, straight rows and standing room |
| Seating orchestration | `backend/app/services/seating.py` | Seat maps, holds, confirmation, tickets and cancellation |
| Persistence | `backend/app/models.py`, `database.py` | Tables, relationships, engine and session lifecycle |
| Contracts | `backend/app/schemas.py` | Pydantic input/output models and UTC serialization |
| Security | `backend/app/security.py` | Argon2 hashing and signed JWTs |
| Configuration | `backend/app/config.py` | Environment, database URL normalisation and `.env` loading |

The dependency functions keep authentication policy out of handlers. Handlers stay small enough to
read top-to-bottom and are exercised by the API suite.

## Data model

```mermaid
erDiagram
    USER ||--o{ BOOKING : makes
    USER ||--o{ SEAT_HOLD : holds
    EVENT ||--o{ BOOKING : receives
    EVENT ||--o{ SHOW : schedules
    VENUE ||--o{ SHOW : hosts
    VENUE ||--o{ VENUE_SECTION : contains
    VENUE_SECTION ||--o{ SEAT : contains
    SHOW ||--o{ SHOW_SEAT : offers
    SEAT ||--o{ SHOW_SEAT : instance
    SHOW ||--o{ SEAT_HOLD : reserves
    SEAT_HOLD ||--o{ SEAT_HOLD_ITEM : includes
    SHOW_SEAT ||--o| SEAT_HOLD_ITEM : locked
    BOOKING ||--o{ BOOKING_ITEM : includes
    SHOW_SEAT ||--o{ BOOKING_ITEM : sold_as
    BOOKING_ITEM ||--o| TICKET : issues
    BOOKING ||--o{ PAYMENT : paid_by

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
    VENUE {
        int id PK
        string name
        string layout_key
        string address
    }
    VENUE_SECTION {
        int id PK
        int venue_id FK
        string name
        string code
        string tier
    }
    SEAT {
        int id PK
        int section_id FK
        string row_label
        int seat_number
        string price_tier
        float price_multiplier
        float view_score
    }
    SHOW {
        int id PK
        int event_id FK
        int venue_id FK
        datetime starts_at
        string booking_mode
        int capacity
        string status
    }
    SHOW_SEAT {
        int id PK
        int show_id FK
        int seat_id FK
        int price_cents
        string status
        int version
    }
    SEAT_HOLD {
        int id PK
        int user_id FK
        int show_id FK
        string status
        datetime expires_at
        int total_cents
        string idempotency_key
    }
    SEAT_HOLD_ITEM {
        int id PK
        int hold_id FK
        int show_seat_id FK
        int price_cents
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
    BOOKING_ITEM {
        int id PK
        int booking_id FK
        int show_seat_id FK
        string seat_label
        int price_cents
        string ticket_code UK
    }
    TICKET {
        int id PK
        int booking_item_id FK
        string code UK
        string status
    }
    PAYMENT {
        int id PK
        int booking_id FK
        string provider
        string status
        int amount_cents
        string reference UK
    }
```

`Booking.total_price` is a snapshot, not a derived column: changing an event price later must not
rewrite historical bookings. Deleting an event with bookings is rejected for the same reason. A
reserved booking also stores per-seat `BookingItem` rows and one `Ticket` per seat, so each guest can
hold a separate code.

## Reserved seating flow

```mermaid
sequenceDiagram
    actor User
    participant SPA as React Router SPA
    participant API as FastAPI
    participant DB as Database

    User->>SPA: Choose showtime and party size
    SPA->>API: GET /api/shows/{id}/seats
    API->>DB: Load show seats and price tiers
    API-->>SPA: Seat map, tiers, prices
    User->>SPA: Select seats (or Smart Match)
    SPA->>API: POST /api/shows/{id}/holds
    API->>DB: SELECT ... FOR UPDATE, mark seats held
    API-->>SPA: Hold, countdown and summary
    User->>SPA: Pay with a test card
    SPA->>API: POST /api/holds/{id}/confirm
    API->>DB: Atomic claim, booking, items, tickets, payment
    API-->>SPA: Booking, payment reference, ticket codes
```

Holds expire after ten minutes. The confirmation path is idempotent, so a retried request returns
the existing booking instead of creating a second one. General-admission events skip the seat map and
use `/api/events/{id}/book` with a ticket count.

The conditional `UPDATE` in the general-admission path is the concurrency control: two requests
competing for the last seat cannot both succeed, even without an application-level lock.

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
| Server-side seat holds | Prevent double-selling while a guest pays | Expiry sweeper and extra tables |
| Conditional `UPDATE` for general admission | Correct under concurrency without locks | Requires checking `rowcount` |
| Price snapshot on booking | Historical totals stay true | Duplicate data by design |
| Tier multipliers per seat | Front rows and lower bowls can cost more | More pricing data to maintain |
| Return UTC-aware timestamps | SQLite drops tzinfo; clients render local time | All API consumers must treat values as UTC |
| Role in the user row | Simple provisioning for the kata | No fine-grained permissions |
| SQLite locally, PostgreSQL via Compose/Render | Fast feedback; production-like option | SQLite has weaker concurrency guarantees |
| React Router with real URLs | Back, refresh and deep links behave normally | The server needs an SPA fallback |
| Simulated payment provider | Demonstrates the full checkout and receipt flow safely | No real money or card data |
| Single same-origin container | No CORS or separate static host | One process serves both API and assets |

## Quality attributes

- **Correctness:** 58 backend tests cover the brief, seating, holds, pricing and payments; 92% line
  coverage.
- **Security:** Argon2 hashing, JWT expiry, admin guards, ownership checks, CORS allow-list,
  `nosniff`, `DENY` framing and a strict referrer policy. Card numbers are never stored.
- **Observability:** `/health` (liveness), `/ready` (database probe), request IDs echoed in
  `X-Request-ID`, and one structured timing log line per request.
- **Accessibility:** labelled inputs, dialog roles, Escape-to-close, focus-visible rings and a
  skip link.
- **Operability:** environment configuration, a production Docker image, a Render blueprint,
  automatic first-boot seeding and CI for both stacks.

## Future work

- Alembic migrations instead of `Base.metadata.create_all` for schema evolution.
- Real payment integration with webhooks and refunds.
- Email and wallet delivery for ticket codes.
- Refresh tokens and revocation for longer sessions.
- Pagination and sorting for large event catalogues.
- Rate limiting on authentication endpoints.
