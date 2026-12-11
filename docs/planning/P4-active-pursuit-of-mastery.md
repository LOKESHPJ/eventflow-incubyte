---
title: P4 — Active Pursuit of Mastery
principle: P4
status: active
tags:
  - project/eventflow
  - principle
---

# P4 — Active Pursuit of Mastery

> *Learn the rules, bend them, then master them.*

## What it means

Use the hard problem to learn something reusable, then write down the trade-off so the team benefits.

## On EventFlow

- Built a reserved-seating domain: venues, sections, seats, show seats, holds, booking items and tickets.
- Modelled six physical layouts: standing, conference, workshop, theatre, stadium and comedy.
- Added tier pricing, a controlled state machine and idempotent confirmation.
- Refactored email normalization, event lookup and UTC handling when the duplication became real.
- Documented architecture and decisions instead of leaving knowledge in code only.

## Evidence

- [[02-technical-spec|Technical spec]]
- [[05-delivery-plan#6. Definition of Done|Definition of Done]]
- [[08-decisions/adr-002-server-side-holds|ADR-002 — holds]]
- [[08-decisions/adr-005-position-pricing|ADR-005 — pricing]]
- `docs/architecture.md`

## Review question

Which part of this system would you trust yourself to change on day one, and which part needs pairing?

Back to [[Home]] · [[01a-six-principles|All six principles]]
