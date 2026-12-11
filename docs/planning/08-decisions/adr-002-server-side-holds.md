---
title: ADR-002 — Server-side seat holds
status: accepted
date: 2026-12-11
owner: Lokesh P J
tags:
  - project/eventflow
  - adr
---

# ADR-002 — Server-side seat holds

## Context

A seat map lets a customer pick a specific seat, then spend time entering payment details. Without a
reservation, another customer could take the seat in between. Client-only selection cannot prevent
double selling.

## Decision

Create a server-side `SeatHold` when seats are selected:

- Holds last ten minutes.
- Seats move `available → held` atomically.
- A hold is owner-only and has a maximum of ten tickets.
- Confirmation claims the hold once and creates the booking, items and tickets.
- Retrying confirmation returns the existing booking (idempotent).
- Expired or released holds return seats to `available`.

## Consequences

Positive:

- No double selling during checkout.
- The customer sees a real countdown and a clear reservation.
- Expired inventory is reusable.

Negative:

- A sweeper/expiry check is required.
- More tables and state to test.
- A hold can be abandoned; inventory is unavailable for up to ten minutes.

## Alternatives considered

- **No hold, confirm immediately** — simpler, but the customer can lose the seat at payment.
- **Client timer only** — cannot be trusted.
- **Long-lived cart** — blocks inventory and creates support problems.

## Evidence

- `test_seating.py`: hold creation, expiry, duplicate seats, idempotent confirm, decline release.
- `routers/seating.py` and `services/seating.py`.
- [[02-technical-spec#5. Seating state machine]].
