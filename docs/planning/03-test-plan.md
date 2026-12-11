---
title: Test Plan
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - quality/test-plan
---

# Test Plan

> [!summary]
> The strategy is test-first where behaviour is deterministic, API-level where the database is
> involved, component-level for UI helpers, and manual/exploratory for the complete browser journey.
> The baseline agreed before implementation is [[03a-pre-project-test-plan|Pre-project test plan]].

> [!info] Six principles
> The quality choices map to P1/P5 in [[01a-six-principles|The Six Incubyte Principles]].

## 1. Objectives

- Prove every business rule in the brief has an executable or documented check.
- Prove the TDD history is real: red commits fail, green commits pass.
- Catch regressions in auth, booking, seating, pricing, payments and admin.
- Keep the production build accessible and deployable.
- Make the evidence reviewable in under ten minutes.

## 2. Scope

### In scope

- Authentication, roles and ownership.
- Event listing, search, filters and admin CRUD.
- General-admission booking, cancellation and price snapshots.
- Reserved seating: shows, layouts, seat maps, holds, Smart Match, confirmation and tickets.
- Position-based pricing.
- Simulated payment success/decline.
- Admin control room.
- Frontend helpers, routing, theme and accessibility.
- CI, deployment smoke checks and the TDD verifier.

### Out of scope

- Real payment provider integration.
- Load, soak and penetration testing.
- Real PostgreSQL multi-writer concurrency (documented gap).
- Cross-browser visual regression.
- Email/SMS delivery.

## 3. Strategy

```mermaid
flowchart TB
    A[Requirement] --> B[Acceptance criteria]
    B --> C[Failing test]
    C --> D[Smallest implementation]
    D --> E[Green suite]
    E --> F[Refactor]
    F --> G[Manual E2E]
    G --> H[Release evidence]
```

| Level | Tool | What it proves |
| --- | --- | --- |
| Unit / domain | pytest | Pure rules: formatting, pricing, state transitions |
| API integration | pytest + FastAPI TestClient + SQLite | Auth, CRUD, holds, payments, tickets, admin |
| Frontend unit | Vitest | Currency, dates, sorting, seats, showtimes, payments |
| Build | TypeScript + Vite | Types compile and the bundle is producible |
| Manual E2E | Browser | The real UI, routing, theme, accessibility and console |
| History | `scripts/verify_tdd.py` | Red/green claims are executable |

## 4. Environments

| Environment | Purpose | Data |
| --- | --- | --- |
| Local SQLite | Fast development and automated tests | Temporary test database, demo seed |
| Local same-origin `:8000` | Production-mode browser checks | Seeded demo catalogue |
| Render Free | Public demo | SQLite inside the container, seeded on boot |
| PostgreSQL (Compose/blueprint) | Production-like option | Managed database |

Commands:

```bash
# Backend
cd backend
.venv\Scripts\python.exe -m pytest -q
.venv\Scripts\python.exe -m pytest -q --cov=app --cov-report=term-missing

# Frontend
cd frontend
npm test -- --run
npm run build

# TDD history
backend\.venv\Scripts\python.exe scripts\verify_tdd.py
```

## 5. Test data

- Eight demo events cover every layout and both booking modes.
- Accounts: `user@eventflow.dev` and `admin@eventflow.dev`.
- Payment cards: `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` declines.
- Seeded events: Dj vibes, Neon Nights Live, Laugh Riot, The Last Act, Ceramics Lab,
  Cloud Native Summit, Aurora Nights and Mumbai Derby.
- The seed is deterministic; re-running it rebuilds the catalogue and keeps other accounts.

## 6. Entry and exit criteria

### Entry

- The app builds and the test database is creatable.
- The demo catalogue is seeded.
- Required environment variables are present.

### Exit

- 100% of automated tests pass.
- No critical or high severity defect open.
- Coverage at or above 90% for backend statements.
- All critical journeys manually verified.
- TDD verifier reports 12/12.
- CI green and the production build succeeds.

## 7. Coverage

| Area | Result |
| --- | --- |
| Backend tests | **58 passed** |
| Backend coverage | **92%** statements |
| Frontend tests | **36 passed** across 7 files |
| TDD states | **12/12** matched |
| Critical E2E journeys | Discovery, reserved booking, standing booking, payment, cancellation, admin |

Coverage is a guide, not the goal. The important rule is that every brief behaviour has a check,
including the unhappy paths.

## 8. Automation map

| Area | Files |
| --- | --- |
| API, auth, events, booking, cancellation, payments, admin | `backend/tests/test_api.py` |
| Reserved seating, layouts, holds, tickets, pricing | `backend/tests/test_seating.py` |
| Database URL normalisation | `backend/tests/test_config.py` |
| Currency, sorting, countdowns, saved events | `frontend/src/lib/*.test.ts` |
| Calendar export | `frontend/src/lib/calendar.test.ts` |
| Seat and showtime helpers | `frontend/src/lib/seats.test.ts`, `showtimes.test.ts` |
| Payment formatting/validation | `frontend/src/lib/payment.test.ts` |

## 9. Manual E2E checklist

- [x] Register and sign in; normal user has no Manage tab.
- [x] Admin signs in; Manage appears.
- [x] Search, venue/category/price filters and reset.
- [x] Date tabs and sorting update the lineup.
- [x] Save an event and see it in Saved.
- [x] Open event detail; URL becomes `/events/:id`; Back returns to Discover.
- [x] Book two reserved seats; Smart Match selects a consecutive group and explains it.
- [x] Seat story shows section, row, view score and togetherness.
- [x] Hold countdown runs; payment succeeds; one ticket per seat.
- [x] Decline card shows an error and creates no booking.
- [x] Booking detail is owner-only.
- [x] Cancel a future booking; seats return.
- [x] Standing event skips the seat map and books general admission.
- [x] Theatre, stadium, comedy, workshop and conference layouts render correctly.
- [x] Theme toggle persists after reload.
- [x] Flow Intelligence mood changes the lineup and recommendation.
- [x] Admin control room shows revenue, bookings, seats sold, holds and payments.
- [x] Deep links `/events/4`, `/bookings` and `/manage` load through the SPA fallback.
- [x] No console errors during the critical flows.

## 10. Defect management

| Severity | Definition | Response |
| --- | --- | --- |
| Critical | Data loss, overselling, auth bypass | Stop release; fix test-first |
| High | A core journey is blocked | Fix before release |
| Medium | Wrong number/label with a workaround | Fix or document in the risk register |
| Low | Cosmetic or copy issue | Backlog |

Every defect gets a failing test first, then the smallest fix, then the suite green.

## 11. Risks to the test strategy

- SQLite does not prove multi-writer PostgreSQL behaviour.
- The free Render instance can cold-start, so browser timing checks must wait for the app.
- The simulated payment provider is not a security test of a real PSP.
- Manual accessibility checks are not a screen-reader audit.

See [[07-risk-register|Risk register]] for mitigations.

## 12. Evidence

- [`docs/test-report.md`](../test-report.md)
- [`docs/test-output.txt`](../test-output.txt)
- [`docs/tdd-evidence.md`](../tdd-evidence.md)
- `scripts/verify_tdd.py`
- GitHub Actions run for the current `master`
- [[04-test-cases|Test cases]]
- [[06-traceability|Traceability matrix]]
