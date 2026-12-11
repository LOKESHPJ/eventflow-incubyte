---
title: Traceability Matrix
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - quality/traceability
---

# Traceability Matrix

> [!info] Purpose
> Prove that each requirement is implemented, tested and evidenced. This is the note to open when a
> reviewer asks “where is that covered?”

## Legend

- **Code** — the primary implementation location.
- **Automated** — the suite that exercises the rule.
- **Evidence** — the human-readable receipt.

## Functional requirements

| Requirement | Code | Automated | Evidence |
| --- | --- | --- | --- |
| FR-01 Register / login | `routers/auth.py`, `security.py` | `test_api.py` | [[04-test-cases#Authentication and access]] |
| FR-02 Current profile | `routers/auth.py`, `dependencies.py` | `test_api.py` | Test report |
| FR-03 Admin guard | `dependencies.py` | `test_api.py`, `test_seating.py` | Compliance matrix |
| FR-04 Session expiry | `frontend/src/api.ts`, `App.tsx` | Manual | Feedback log |
| FR-05 Upcoming events | `routers/events.py` | `test_api.py` | Test report |
| FR-06 Search / filters | `routers/events.py`, `Discover.tsx` | `test_api.py` | Manual checklist |
| FR-07 Sorting / countdowns | `frontend/src/lib/discovery.ts` | `discovery.test.ts` | Frontend suite |
| FR-08 Saved events | `App.tsx`, `Discover.tsx` | `discovery.test.ts`, manual | Manual checklist |
| FR-09 Date tabs | `frontend/src/lib/discovery.ts` | `discovery.test.ts` | Frontend suite |
| FR-10 Calendar export | `frontend/src/lib/calendar.ts` | `calendar.test.ts` | Manual checklist |
| FR-11 Party-first flow | `SeatBookingModal.tsx` | Manual + API | Screenshots 09–13 |
| FR-12 Reserved seating | `services/venues.py`, `services/seating.py` | `test_seating.py` | Layout smoke test |
| FR-13 Smart Match | `services/seating.py`, `SeatMapView.tsx` | `test_seating.py` | Test report |
| FR-14 Holds | `services/seating.py`, `routers/seating.py` | `test_seating.py` | Test report |
| FR-15 Max tickets | `config.py`, `services/seating.py` | `test_seating.py` | Test report |
| FR-16 Idempotent confirm | `routers/seating.py` | `test_seating.py` | Test report |
| FR-17 General admission | `routers/bookings.py` | `test_api.py`, `test_seating.py` | Test report |
| FR-18 Cancellation | `routers/bookings.py`, `services/seating.py` | `test_api.py`, `test_seating.py` | Test report |
| FR-19 Price snapshot | `models.py`, `routers/bookings.py` | `test_api.py` | Test report |
| FR-20 UTC contract | `timeutils.py`, `schemas.py` | `test_api.py` | Feedback log |
| FR-21 Simulated payment | `routers/seating.py`, `services/seating.py` | `test_api.py`, `test_seating.py` | Test report |
| FR-22 No card storage | `models.py` Payment | `test_seating.py`, review | Technical spec §7 |
| FR-23 Receipt | `SeatBookingModal.tsx` | Manual | Screenshot 13, 25 |
| FR-24 Tickets | `services/seating.py`, `models.py` | `test_seating.py` | Test report |
| FR-25 Owner-only access | `routers/seating.py` | `test_seating.py` | Test report |
| FR-26 Event CRUD | `routers/events.py` | `test_api.py` | Test report |
| FR-27 Add capacity | `routers/events.py` | `test_api.py` | Test report |
| FR-28 Publish shows | `routers/seating.py`, `services/venues.py` | `test_seating.py` | Layout smoke test |
| FR-29 Control room | `routers/admin.py`, `App.tsx` | `test_api.py` | Screenshot 26 |
| FR-30 Role navigation | `App.tsx`, `dependencies.py` | Manual + API | Compliance matrix |
| FR-31 Real URLs | `main.tsx`, `App.tsx` | Manual | Routing section |
| FR-32 Back behaviour | `App.tsx` | Manual | Routing section |
| FR-33 Themes | `App.tsx`, `style.css` | Manual | Screenshot 24 |
| FR-34 Flow Intelligence | `Discover.tsx` | Manual | Screenshot 22 |
| FR-35 Accessibility | components, `style.css` | Manual | Test report |
| FR-36 Hidden entry prices | `App.tsx`, `SeatMapView.tsx` | Manual | Screenshot 09 |

## Non-functional requirements

| Requirement | Implementation | Test / evidence |
| --- | --- | --- |
| NFR-01 No overselling | Conditional updates, holds | `test_api.py`, `test_seating.py` |
| NFR-02 Security | Argon2, JWT, guards, headers | `test_api.py`, middleware |
| NFR-03 Reliability | `/health`, `/ready` | `test_api.py` |
| NFR-04 Testability | 94 tests, TDD verifier | Test report, verifier |
| NFR-05 Accessibility | Labels, roles, focus, skip link | Manual checklist |
| NFR-06 Observability | Request ID, timing logs | `test_api.py` |
| NFR-07 Performance | Indexed queries, small payloads | Manual demo |
| NFR-08 Portability | SQLite/PostgreSQL config | Compose, Render |
| NFR-09 Deployability | Single container, SPA fallback | Render live URL |

## TDD slices

| Slice | Red | Green | Refactor |
| --- | --- | --- | --- |
| Authentication | `de96c81` | `98444a3` | `4c6cee7` |
| Event management | `c74da4e` | `0c194e5` | `78dfaa8` |
| Search | `7ea16c2` | `86c2b86` | — |
| Booking | `4c7468c` | `5ed5b96` | — |
| Cancellation | `0464feb` | `6ad377b` | — |
| Booking details + UTC | `d24e7cf` | `4c57496` | `cba01cd` |

## Evidence index

- [[01-product-spec|Product spec]]
- [[02-technical-spec|Technical spec]]
- [[03-test-plan|Test plan]]
- [[04-test-cases|Test cases]]
- [[05-delivery-plan|Delivery plan]]
- [`docs/test-report.md`](../test-report.md)
- [`docs/tdd-evidence.md`](../tdd-evidence.md)
- [`docs/assessment-compliance.md`](../assessment-compliance.md)
- `scripts/verify_tdd.py`
