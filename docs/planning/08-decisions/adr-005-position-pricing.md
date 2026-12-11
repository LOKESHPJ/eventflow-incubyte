---
title: ADR-005 — Position-based pricing
status: accepted
date: 2026-12-11
owner: Lokesh P J
tags:
  - project/eventflow
  - adr
---

# ADR-005 — Position-based pricing

## Context

A single ticket price is unrealistic for reserved venues. Front rows and lower bowls are worth more
than rear or upper seats. The product also needs to hide prices on entry screens but show them at
selection and checkout.

## Decision

Store a `price_tier` and `price_multiplier` on each seat and a final `price_cents` on each show seat.

| Layout | Pricing shape |
| --- | --- |
| Theatre | Front/high → middle/medium → back/low |
| Stadium | Lower/high → middle/medium → upper/low |
| Comedy | Front arc higher than rear |
| Conference / Workshop | Front rows higher than rear |
| Standing | Single general-admission price |

The seat map, hold summary and checkout show the price. Entry/discovery screens do not.

## Consequences

Positive:

- Realistic venue economics.
- The total is explainable seat by seat.
- Price snapshots protect historical bookings.

Negative:

- More pricing data to generate and test.
- Layout changes must preserve a sensible tier map.

## Alternatives considered

- **One price per event** — simpler but unrealistic.
- **Dynamic demand pricing** — more complexity than the kata needs.
- **Client-computed price** — unsafe; the server must own the price.

## Evidence

- `services/venues.py` layout and multiplier tables.
- `ShowSeat.price_cents` and `Seat.price_tier`.
- `test_seating.py` tier and price assertions.
- [[02-technical-spec#6. Pricing]].
