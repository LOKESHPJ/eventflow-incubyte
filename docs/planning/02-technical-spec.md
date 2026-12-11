---
title: Technical Specification
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - spec/technical
---

# Technical Specification

> [!info] Scope
> This note explains how the product is built and why. Detailed decisions are in
> [[08-decisions/adr-001-react-router|the decision records]].

## 1. Architecture

```mermaid
flowchart LR
    U[User / Admin] -->|HTTPS + JWT| SPA[React 19 SPA<br/>Vite + React Router]
    SPA -->|JSON /api| API[FastAPI]
    API --> AUTH[Auth + role guards]
    API --> EVENTS[Events + search]
    API --> SEATING[Seating + holds + tickets]
    API --> PAY[Simulated payments]
    API --> ADMIN[Admin control room]
    AUTH --> DB[(PostgreSQL<br/>or SQLite)]
    EVENTS --> DB
    SEATING --> DB
    PAY --> DB
    ADMIN --> DB
    API -->|same origin| STATIC[Built SPA + assets]
    CI[GitHub Actions] -->|pytest + vitest + build| API
```

### Runtime shape

- One container builds the SPA with Node and serves it from FastAPI.
- The API is mounted under `/api`; the SPA fallback serves any non-API path.
- Locally, SQLite is the default; PostgreSQL is available through Compose and Render.
- Render Free runs the same container. The current free demo uses SQLite, so data resets on
  redeploy and is seeded on boot.

## 2. Modules

| Area | Location | Responsibility |
| --- | --- | --- |
| App entry | `backend/app/main.py` | FastAPI app, middleware, routers, SPA fallback, seed hook |
| Auth | `routers/auth.py`, `security.py`, `dependencies.py` | Register, login, JWT, role guards |
| Events | `routers/events.py` | List, search, CRUD, add seats |
| Bookings | `routers/bookings.py` | General-admission booking and cancellation |
| Seating | `routers/seating.py` | Shows, seat maps, recommendations, holds, confirm, tickets |
| Admin | `routers/admin.py` | Control-room overview |
| Venue layouts | `services/venues.py` | Six layout generators and price tiers |
| Seating domain | `services/seating.py` | Hold lifecycle, confirmation, tickets, cancellation |
| Models | `models.py` | Users, events, venues, shows, seats, holds, bookings, tickets, payments |
| Contracts | `schemas.py` | Pydantic input/output and UTC serialization |
| Frontend | `frontend/src` | React app, routing, theme, booking dialog, admin workspace |

## 3. Data model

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
    BOOKING ||--o{ BOOKING_ITEM : includes
    BOOKING_ITEM ||--o| TICKET : issues
    BOOKING ||--o{ PAYMENT : paid_by
```

Key rules:

- `ShowSeat` is the per-show inventory row. Status moves `available → held → booked`.
- `SeatHold` has `expires_at`, `status`, `total_cents` and an optional idempotency key.
- `BookingItem` stores the seat label, price and unique ticket code.
- `Payment` stores provider, status, amount, reference and the card last four only.
- `Booking.total_price` is a price snapshot, not a derived column.

## 4. API surface

All JSON routes are under `/api` unless noted.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/ready` | Database readiness |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current profile |
| GET | `/api/events` | Upcoming events |
| GET | `/api/events/search` | Text/venue/category/price/date filters |
| POST | `/api/events` | Admin create |
| PUT | `/api/events/{id}` | Admin update |
| DELETE | `/api/events/{id}` | Admin delete with booking-history guard |
| POST | `/api/events/{id}/add-seats` | Admin capacity |
| POST | `/api/events/{id}/book` | General-admission booking |
| GET | `/api/bookings/me` | Current user’s bookings |
| POST | `/api/bookings/{id}/cancel` | Owner-only cancellation |
| GET | `/api/events/{id}/shows` | Showtimes |
| POST | `/api/events/{id}/shows` | Admin publish show |
| GET | `/api/shows/{id}/seatmap` | Seat map, tiers and prices |
| GET | `/api/shows/{id}/recommendations` | Smart Match |
| POST | `/api/shows/{id}/holds` | Create a ten-minute hold |
| GET | `/api/holds/{id}` | Hold state and countdown |
| DELETE | `/api/holds/{id}` | Release a hold |
| POST | `/api/holds/{id}/confirm` | Pay/confirm and issue tickets |
| GET | `/api/bookings/{id}` | Booking detail and tickets |
| GET | `/api/tickets/{code}` | Ticket lookup |
| GET | `/api/admin/overview` | Control-room metrics |

Errors are explicit: `400` invalid state, `401` unauthenticated, `403` forbidden, `404` missing,
`409` conflict, `422` validation, `503` not ready.

## 5. Seating state machine

```mermaid
stateDiagram-v2
    [*] --> available
    available --> held: create hold
    held --> available: expiry or release
    held --> booked: confirm payment
    held --> available: payment declined
    booked --> available: eligible cancellation
```

Invariants:

- A seat is in exactly one state per show.
- Hold creation locks candidate rows and rejects any unavailable seat.
- Confirmation is idempotent and owner-only.
- Expired holds are released before new holds are evaluated.
- Cancellation returns reserved seats and keeps an audit trail on the booking.

## 6. Pricing

Each seat has a `price_tier` and `price_multiplier`. `ShowSeat.price_cents` is the final per-show
price.

| Layout | Tier behaviour |
| --- | --- |
| Theatre | Front/top high → middle medium → back low |
| Stadium | Lower bowl high → middle medium → upper low |
| Comedy | Front arc high → rear arc lower |
| Conference / Workshop | Front rows higher than rear rows |
| Standing | Single general-admission price |

Entry screens hide prices. Prices appear in the seat map, hold summary and checkout.

## 7. Payment simulation

- The client posts a test card to the confirm endpoint.
- The server validates the number, expiry and CVV format, then applies the test-card rule.
- Success creates a booking, payment row, booking items and one ticket per seat.
- Decline returns a clear error and releases the hold.
- Only the last four digits are stored; CVV is never stored.

> [!warning] Not production payments
> There is no PSP, webhook, 3-D Secure or refund. This is deliberately a safe simulation for the
> assessment.

## 8. Frontend

- React 19 + TypeScript + Vite.
- `BrowserRouter` supplies real URLs; modal routes are synchronised with the address bar.
- Booking flow stages: showtime → party → seats → checkout → confirmation.
- Flow Intelligence moods, saved events, theme and filters persist in localStorage.
- Seat map renders SVG layouts from API geometry.
- Admin workspace shares the router and guard-derived navigation.

## 9. Security

- Argon2 password hashing.
- HS256 JWT with configurable lifetime.
- `current_user` and `admin_user` dependencies.
- Ownership checks on bookings, holds and tickets.
- CORS allow-list, `nosniff`, `DENY` framing, strict referrer policy.
- Demo accounts are seeded only when `SEED_DEMO=1`; production should disable it.
- `JWT_SECRET` is generated by Render in the current deployment.

## 10. Observability and operations

- `/health` liveness, `/ready` database probe.
- Request ID echoed in `X-Request-ID`.
- One structured timing log line per request.
- Docker image, Render blueprint, first-boot seeding.
- GitHub Actions: backend tests + coverage, frontend tests + build.

## 11. Failure modes

| Failure | Behaviour |
| --- | --- |
| Seat taken between map and hold | `409` with a clear message; map refreshes |
| Hold expires during checkout | Confirmation rejected; seats return; user reselects |
| Double confirm | Idempotent response returns the same booking |
| Payment declined | No booking; hold released |
| Admin route as normal user | `403` from the API, not just hidden UI |
| Database unavailable | `/ready` fails; API returns `503` where appropriate |
| Cold Render start | First request waits for the free instance to wake |

## 12. Decisions

- [[08-decisions/adr-001-react-router|ADR-001 — React Router for real URLs]]
- [[08-decisions/adr-002-server-side-holds|ADR-002 — Server-side seat holds]]
- [[08-decisions/adr-003-simulated-payments|ADR-003 — Simulated payments]]
- [[08-decisions/adr-004-same-origin-render|ADR-004 — Same-origin container on Render]]
- [[08-decisions/adr-005-position-pricing|ADR-005 — Position-based pricing]]
