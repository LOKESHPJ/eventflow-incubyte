---
title: Product Specification
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - spec/product
---

# Product Specification

> [!info] Provenance
> Derived from the Incubyte Event Ticket Booking TDD kata and refined against the shipped product.
> The project-start baseline is [[00a-pre-project-spec|Pre-project specification]]; this note is the
> living requirement catalogue. Acceptance evidence lives in the test suite and the manual checklist.

## 1. Problem

People want to find an event, understand what it costs and where they will sit, reserve a specific
seat, pay and receive a ticket without ambiguity. Operators need one place to publish events, manage
layouts and see what is selling.

The kata starts with a simple seat-count booking flow. EventFlow extends it into a realistic product
without losing the testable core: discovery, reserved seating, holds, payments, tickets and admin.

## 2. Goals

| Goal | Measure |
| --- | --- |
| Make discovery fast | Search, category, date, venue and price filters return in one request |
| Make seat choice trustworthy | Seat map shows section, row, seat, tier and price before payment |
| Prevent double selling | Server-side holds and atomic seat transitions |
| Make checkout believable | Simulated card success/decline, receipt and per-seat tickets |
| Give operators control | Publish shows and see revenue, bookings, seats and payments |
| Keep the demo safe | No real card data, no real charges, seeded demo accounts |

## 3. Non-goals

- Real payment processing, refunds or payouts.
- Email/SMS delivery, wallet passes or QR scanning.
- Multi-tenant organisations, fine-grained permissions or audit export.
- Seat-map editor for arbitrary new venues.
- Native mobile apps.

## 4. Personas

### 4.1 Guest / customer

Wants to discover something worth leaving the house for, understand the price, choose a seat and get
a ticket quickly.

### 4.2 Returning customer

Wants their bookings, ticket codes and cancellation rules in one place.

### 4.3 Operator / admin

Wants to create events, publish reserved or standing shows, add capacity and see the commercial
picture.

## 5. Core journeys

### J1 — Discover and open an event

1. Sign in.
2. Browse the hero, filters, date tabs, mood selector and event cards.
3. Search by text, venue, category or price.
4. Open an event at `/events/:id`.
5. Read the venue, date, policies and availability.

**Success:** the event detail is accurate, deep-linkable and Back returns to Discover.

### J2 — Book a reserved seat

1. Open a reserved event.
2. Choose a showtime.
3. Choose party size.
4. Pick seats manually or use Smart Match.
5. Review the seat story and price.
6. Create a hold and see the countdown.
7. Pay with a test card.
8. Receive a booking and one ticket code per seat.

**Success:** seats are held atomically, the total matches the tiers, the receipt shows the card
ending and the tickets are owner-only.

### J3 — Book general admission

1. Open a standing-room event.
2. Choose a showtime and quantity.
3. Skip the seat map.
4. Pay and receive a booking.

**Success:** no seat map is shown; capacity is reduced atomically.

### J4 — Cancel a booking

1. Open My Bookings.
2. Cancel a confirmed future booking.
3. See the status change and seats return.

**Success:** cancelled, started or another user’s bookings cannot be cancelled.

### J5 — Operate the catalogue

1. Sign in as admin.
2. Create or edit an event.
3. Publish a reserved or standing show with a layout and capacity.
4. Open the control room and read revenue, bookings, seats sold, holds and payments.

**Success:** admin routes reject non-admins, shows are created with the correct layout and the
control room reflects real data.

## 6. Functional requirements

### 6.1 Identity and access

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-01 | Register and sign in | Valid credentials return a JWT and profile; wrong password returns `401` |
| FR-02 | Current profile | `GET /api/auth/me` requires a bearer token and returns the role |
| FR-03 | Admin guard | Non-admin calls to admin routes return `403` |
| FR-04 | Session expiry | An expired token clears the session and returns the user to sign-in |

### 6.2 Discovery

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-05 | Upcoming events | Only future events appear; past events cannot be booked |
| FR-06 | Search and filters | Text, venue, category, min/max price and date range compose correctly |
| FR-07 | Sorting and countdowns | Soonest, price ascending/descending and human countdowns are correct |
| FR-08 | Saved events | Save/unsave is local, persistent and reflected in the Saved filter |
| FR-09 | Date tabs | Today, tomorrow, weekend and month tabs narrow the lineup |
| FR-10 | Calendar export | A valid `.ics` file is produced with UTC timestamps |

### 6.3 Booking

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-11 | Party-first flow | Showtime → party size → seats → hold → checkout → tickets |
| FR-12 | Reserved seating | Seat map shows section, row, seat, tier and price |
| FR-13 | Smart Match | Together, Best view, Aisle, Budget and Accessible select a valid group with a reason |
| FR-14 | Holds | Holds last 10 minutes, are owner-only and expire safely |
| FR-15 | Max tickets | A hold cannot exceed the configured maximum (10) |
| FR-16 | Idempotent confirmation | Retrying confirmation returns the existing booking, not a duplicate |
| FR-17 | General admission | Standing events skip the map and reduce capacity atomically |
| FR-18 | Cancellation | Only the owner can cancel a confirmed, future booking; seats return |
| FR-19 | Price snapshot | Later price changes do not rewrite historical totals |
| FR-20 | UTC contract | API timestamps are UTC-aware; the UI renders local time |

### 6.4 Payments and tickets

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-21 | Simulated payment | Success card confirms; decline card shows an error and no booking |
| FR-22 | No card storage | Only the last four digits and a payment reference are stored |
| FR-23 | Receipt | Confirmation shows total, reference, card ending and payment status |
| FR-24 | Tickets | One code per reserved seat; general admission stores a booking-level reference |
| FR-25 | Owner-only tickets | Another user cannot read or cancel the booking |

### 6.5 Admin

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-26 | Event CRUD | Create, update and delete rules match the brief; duplicate codes return `409` |
| FR-27 | Add capacity | Admin can add seats with validation |
| FR-28 | Publish shows | Reserved or standing show with layout, capacity and time |
| FR-29 | Control room | Revenue, confirmed bookings, seats sold, active holds, recent bookings and payments |
| FR-30 | Role-based navigation | Manage only appears for admins; API enforces the same rule |

### 6.6 Experience

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-31 | Real URLs | `/`, `/events/:id`, `/events/:id/book`, `/bookings`, `/bookings/:id`, `/manage` |
| FR-32 | Browser Back | Back closes a dialog or returns to the previous screen, never leaves the app unexpectedly |
| FR-33 | Themes | Dark “future signal” default and persistent light theme |
| FR-34 | Flow Intelligence | Mood selection filters the lineup and surfaces a live recommendation |
| FR-35 | Accessibility | Labelled controls, dialog roles, Escape close, focus rings, skip link and live regions |
| FR-36 | Hidden entry prices | Ticket prices are not shown on entry/discovery screens; they appear at selection and checkout |

## 7. Non-functional requirements

| ID | Requirement | Target |
| --- | --- | --- |
| NFR-01 | Correctness under concurrency | No overselling under competing requests |
| NFR-02 | Security | Argon2, JWT expiry, admin guards, ownership checks, security headers |
| NFR-03 | Reliability | Health and readiness probes; clear `4xx`/`5xx` semantics |
| NFR-04 | Testability | Every business rule has an automated test or a documented manual check |
| NFR-05 | Accessibility | Keyboard reachable, labelled and focus-visible |
| NFR-06 | Observability | Request ID, timing log and structured API logs |
| NFR-07 | Performance | Catalog and seat-map responses return in well under a second on the demo data |
| NFR-08 | Portability | SQLite locally, PostgreSQL through Compose or Render |
| NFR-09 | Deployability | One container serves API and SPA on the same origin |

## 8. Business rules

- A booking cannot exceed available capacity.
- A past event cannot be booked or cancelled.
- A reservation is confirmed only after payment succeeds.
- A hold expires after ten minutes and releases its seats.
- A reserved seat can belong to at most one active hold or booking.
- One booking produces one ticket per reserved seat.
- Admin-only routes are protected on the server, not only hidden in the UI.
- Prices are snapshotted at booking time.
- Entry screens hide prices; selection and checkout show them.

## 9. Success metrics

| Metric | Target | Current |
| --- | --- | --- |
| Automated tests | 90+ | 94 |
| Backend coverage | 90%+ | 92% |
| Critical flows with E2E verification | All | Discovery, booking, payment, cancel, admin |
| Public deep links | 200 | Yes |
| TDD verifier | 12/12 | 12/12 |

## 10. Open questions

- Should a free deployment keep SQLite or require PostgreSQL for persistence?
- Should ticket codes be QR-renderable in the browser?
- Should cancellation support partial refunds when real payments arrive?
