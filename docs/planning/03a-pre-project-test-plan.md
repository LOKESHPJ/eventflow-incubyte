---
title: Pre-Project Test Plan — Baseline
status: baseline
version: 0.1
baseline_date: 2026-12-10
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - quality/baseline
  - status/baseline
---

# Pre-Project Test Plan — Baseline 0.1

> [!info] Document control
> **Baseline date:** 10 December 2026 · **Owner:** Lokesh P J · **Status:** baseline accepted
>
> This plan was captured at project initiation from the assessment brief. It defines how the build
> would be tested before implementation started. The living version, with final results, is
> [[03-test-plan|the test plan]].

## 1. Quality objectives

1. Every business rule in the brief has an executable test.
2. The Git history proves the tests failed before the implementation existed.
3. The unhappy paths are tested, not just the happy path.
4. The production build compiles and the public demo works.
5. A reviewer can reproduce the evidence without trusting a claim.
6. Known gaps are written down rather than hidden.

## 2. Test strategy

```mermaid
flowchart TB
    A[Brief] --> B[Acceptance criteria]
    B --> C[Red test]
    C --> D[Green implementation]
    D --> E[Refactor]
    E --> F[API + frontend suites]
    F --> G[Manual browser pass]
    G --> H[Release evidence]
```

| Layer | Tool | Scope |
| --- | --- | --- |
| Domain / unit | pytest | Validation, pricing, formatting, state transitions |
| API integration | pytest + TestClient + SQLite | Auth, CRUD, booking, holds, payments, tickets, admin |
| Frontend unit | Vitest | Currency, dates, sorting, seats, showtimes, payments |
| Build | TypeScript + Vite | Types and production bundle |
| Manual E2E | Browser | Real UI, routing, theme, accessibility, console |
| History | `verify_tdd.py` | Red/green claims are executable |

## 3. TDD policy

For every deterministic backend behaviour:

1. Add a test that fails for the right reason.
2. Run it and capture the failure count.
3. Implement the smallest change that passes.
4. Run the full suite; do not weaken unrelated tests.
5. Refactor only when it removes real duplication.
6. Commit the test and implementation separately.

No feature is “done” because the UI looks right. A green suite and a browser check are both required
when the surface changes.

## 4. Environments and tools

| Environment | Purpose |
| --- | --- |
| Local SQLite | Fast test loop and development |
| Local same-origin `:8000` | Production-mode browser verification |
| Render Free | Public demo and deployment smoke test |
| PostgreSQL (Compose/blueprint) | Production-like database option |

Tooling: Python 3.12, pytest, FastAPI TestClient, Vitest, TypeScript, Vite, GitHub Actions, Docker,
Render.

## 5. Test data

- Eight demo events, one per layout/mode where possible.
- Two accounts: normal user and admin.
- Payment test cards: success `4242 4242 4242 4242`; decline `4000 0000 0000 0002`.
- Seeded shows must produce deterministic seat counts and tiers.
- Tests use an isolated database; the demo seed is separate.
- No real customer data or card data is used.

## 6. Entry criteria

- The app imports and the test database is creatable.
- Dependencies install from the lock/requirements files.
- The demo seed runs without error.
- Required environment variables are documented.
- The feature has an ID and acceptance criteria.

## 7. Exit criteria

- 100% of automated tests pass.
- No critical or high severity defect open.
- Backend statement coverage at or above 90%.
- All critical journeys manually verified.
- TDD verifier reports 12/12.
- CI green and production build succeeds.
- Known gaps documented in the risk register.

## 8. Risk-based test priority

| Priority | Area | Why |
| --- | --- | --- |
| P0 | Booking and seat invariants | Double selling or lost money is unacceptable |
| P0 | Auth and admin guards | Role bypass is a security defect |
| P0 | Payment success/decline | A false success creates an invalid booking |
| P1 | Holds and expiry | Inventory correctness and recovery |
| P1 | Pricing and totals | Customer trust and historical accuracy |
| P1 | Cancellation | Ownership and seat restoration |
| P2 | Search, filters, sorting | Discovery quality |
| P2 | Routing and Back | Product feel and deep links |
| P2 | Theme and moods | Experience quality |
| P3 | Copy and visual polish | Low risk, high presentation value |

## 9. Planned test coverage

| Epic | Planned cases | Planned automation |
| --- | --- | --- |
| Identity | Register, login, wrong password, duplicate email, profile, guards | API |
| Discovery | Future events, filters, sorting, saved, date tabs | API + frontend |
| Event detail | Policies, calendar export, deep link | Frontend + manual |
| General admission | Valid booking, overbooking, invalid quantity, cancel rules | API |
| Reserved seating | Showtimes, seat map, Smart Match, holds, confirm, tickets | API + manual |
| Pricing | Tier assignment, totals, hidden entry prices | API + manual |
| Payments | Success, decline, formatting, receipt, no storage | API + frontend + manual |
| Admin | CRUD, duplicate code, delete guard, publish show, overview | API + manual |
| Experience | URLs, Back, themes, moods, accessibility | Manual |
| Platform | Health, readiness, headers, request ID, deploy | API + smoke |

The detailed cases are in [[04-test-cases|Test cases]].

## 10. Automation plan

- Backend tests live in `backend/tests/`.
- Frontend helper tests live beside the helpers in `frontend/src/lib/`.
- CI runs backend tests with coverage, frontend tests and the production build.
- The TDD verifier creates isolated worktrees and runs the suite at each red/green commit.
- Reports: `docs/test-report.md`, `docs/test-output.txt`, GitHub Actions logs.

## 11. Defect workflow

| Step | Action |
| --- | --- |
| 1 | Reproduce with the smallest scenario |
| 2 | Write a failing regression test |
| 3 | Fix the cause, not the symptom |
| 4 | Run the full suite |
| 5 | Record the feedback and the change |

Severity:

- **Critical** — data loss, overselling, auth bypass. Stop release.
- **High** — core journey blocked. Fix before release.
- **Medium** — wrong number/label with a workaround. Fix or document.
- **Low** — cosmetic. Backlog.

## 12. Manual E2E plan

The browser pass covers:

- Sign-in and role-based navigation.
- Search, filters, sorting, date tabs and saved events.
- Event detail and calendar export.
- Reserved booking: showtime, party, Smart Match, seat story, hold, payment, tickets.
- Standing booking: no seat map, general admission, receipt.
- Decline path: error and no booking.
- Cancellation and seat restoration.
- Admin CRUD, publish show and control room.
- Theme, moods, deep links and Back.
- No console errors.

## 13. Evidence plan

| Evidence | Location |
| --- | --- |
| Test results and coverage | `docs/test-report.md` |
| Raw pytest output | `docs/test-output.txt` |
| Red/green commit table | `docs/tdd-evidence.md` |
| Executable verifier | `scripts/verify_tdd.py` |
| CI runs | GitHub Actions |
| Screenshots | `docs/screenshots/` |
| Live demo | <https://eventflow-incubyte.onrender.com> |
| Requirement mapping | [[06-traceability|Traceability]] |

## 14. Planned vs actual

| Measure | Baseline plan | Actual |
| --- | --- | --- |
| Backend tests | 40+ | **58** |
| Frontend tests | 15+ | **36** |
| Coverage | 90%+ | **92%** |
| TDD states | All core slices | **12/12** |
| Critical journeys | All | **All verified** |
| Public demo | One URL | **Live on Render Free** |
| CI | Green | **Green** |

## 15. What changed after baseline

- Reserved seating, six layouts, holds, tier pricing and payments were added as quality scope. Each
  brought its own tests before implementation.
- The frontend suite grew from formatting helpers to seats, showtimes and payments.
- The free Render deployment introduced a new operational risk: cold starts and SQLite reset on
  redeploy. It is documented as R-04/R-05 in [[07-risk-register|the risk register]].
- The privacy history rewrite invalidated early commit hashes. The evidence was remapped and the
  verifier re-run.

## 16. Change log

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-10 | Test strategy and planned coverage at kickoff |
| 1.0 | 2026-12-11 | Reconciled with final results and known gaps |

## 17. Related notes

- [[00a-pre-project-spec|Pre-project spec]]
- [[01a-six-principles|Six principles]]
- [[03-test-plan|Living test plan]]
- [[04-test-cases|Test cases]]
- [[06-traceability|Traceability]]
- [[10-project-graph.canvas|Project graph]]
