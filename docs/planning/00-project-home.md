---
title: EventFlow — Project Home
status: active
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - status/active
---

# EventFlow — Project Home

> [!summary]
> A full-stack event ticketing product built for the Incubyte TDD kata: reserved seating,
> general admission, venue-specific layouts, simulated payments, admin operations and real URLs.

## Snapshot

| Item | Value |
| --- | --- |
| Live demo | <https://eventflow-incubyte.onrender.com> |
| Repository | <https://github.com/LOKESHPJ/eventflow-incubyte> |
| Release | `v1.7.0-seating` |
| Stack | FastAPI · SQLAlchemy · PostgreSQL/SQLite · React 19 · TypeScript · Vite |
| Hosting | Render Free, single same-origin Docker container |
| Backend tests | **58 passed** |
| Frontend tests | **36 passed** |
| Coverage | **92%** |
| Demo events | **8** |
| Venue layouts | **6** |

> [!warning] Free-tier behaviour
> Render Free sleeps after inactivity, so the first request can take up to a minute. The current
> free deployment uses SQLite inside the container, so demo data resets on redeploy and is seeded
> again on boot. For persistent bookings, attach PostgreSQL with the tracked `render.yaml`.

## The six principles

These are the operating rules behind the build, not wall art. The full mapping is in
[[01a-six-principles|The Six Incubyte Principles]].

| Principle | How it shows up here |
| --- | --- |
| **Relentless Pursuit of Quality with Pragmatism** | Test-first slices, unhappy paths, TDD verifier, 92% coverage |
| **Extreme Ownership** | Health/readiness, observability, documented free-tier limits |
| **Proactive Collaboration** | ADRs, traceability, small commits, reviewable docs |
| **Active Pursuit of Mastery** | Reserved seating, six layouts, holds, pricing, payments |
| **Give, Invite, and Act on Feedback** | Browser findings and regressions recorded and fixed |
| **Create Ecstatic Customers** | Clear totals, accessible UI, no fake urgency, working demo |

**Principle nodes:** [[P1-quality-with-pragmatism|P1 Quality]] · [[P2-extreme-ownership|P2 Ownership]] ·
[[P3-proactive-collaboration|P3 Collaboration]] · [[P4-active-pursuit-of-mastery|P4 Mastery]] ·
[[P5-feedback|P5 Feedback]] · [[P6-ecstatic-customers|P6 Customers]]

## Blueprint

| Note | What it is |
| --- | --- |
| [[00a-pre-project-spec|Pre-project spec]] | The baseline scope, requirements and success criteria |
| [[03a-pre-project-test-plan|Pre-project test plan]] | The quality strategy agreed before implementation |
| [[01a-six-principles|Six principles]] | Principle → requirement → test → evidence |
| [[10-project-graph.canvas|Project graph]] | Visual canvas of brief → principles → spec → tests → release |
| [[10-project-graph|Graph notes]] | Mermaid version and reading guide |

## What is proven

- [x] Authentication with Argon2 + JWT and role-guarded admin routes
- [x] Event discovery, search filters, sorting, countdowns and saved events
- [x] Party-first flow: showtime → party size → seats → hold → payment → tickets
- [x] Six layouts: standing, conference, workshop, theatre, stadium and comedy
- [x] Position-based price tiers and hidden entry prices
- [x] Ten-minute holds, idempotent confirmation and one ticket per seat
- [x] Simulated payments with success and decline test cards
- [x] Admin control room: revenue, bookings, seats sold, holds, payments
- [x] React Router URLs and browser Back behaviour
- [x] Dark/light theme and Flow Intelligence moods
- [x] 94 automated tests, CI green and a TDD verifier with **12/12** red/green states

## 10-minute review path

1. Open [[10-project-graph.canvas|the project graph]] — the one-screen blueprint.
2. Read [[00a-pre-project-spec|the pre-project spec]] — what was agreed before the build.
3. Read [[03a-pre-project-test-plan|the pre-project test plan]] — how quality was planned.
4. [[01a-six-principles|Check the six principles]] — how they map to real evidence.
5. [[02-technical-spec|Skim the technical spec]] — how it is built.
6. [[04-test-cases|Check the test cases]] — the requirement-level detail.
7. [[06-traceability|Follow one requirement]] — requirement → code → test → evidence.
8. Run `backend\.venv\Scripts\python.exe scripts\verify_tdd.py` — 12/12 states.
9. Open the live demo and sign in with a demo account.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| User | `user@eventflow.dev` | `UserFlow2026!` |
| Admin | `admin@eventflow.dev` | `EventFlow2026!` |

Payment test cards: `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` declines. No real card
data is stored and no money moves.

## Map

```mermaid
flowchart LR
    H[Project home] --> P[Product spec]
    H --> T[Technical spec]
    H --> Q[Test plan]
    Q --> TC[Test cases]
    H --> D[Delivery plan]
    D --> TR[Traceability]
    H --> R[Risk register]
    T --> ADR[Decision records]
```

## Current focus

- Keep the Render demo seeded and healthy on the free plan.
- Keep the planning vault aligned with the code and the test evidence.
- Next engineering step: attach PostgreSQL and add Alembic migrations for persistent data.
