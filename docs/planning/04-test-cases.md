---
title: Test Cases
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - quality/test-cases
---

# Test Cases

> [!info] How to read this
> Each case links to a requirement from [[01-product-spec|the product spec]]. “Automated” means the
> behaviour is covered by the backend or frontend suite; “Manual” means the browser checklist in
> [[03-test-plan|the test plan]] proves it.

## Authentication and access

| ID | Requirement | Scenario | Expected | Type |
| --- | --- | --- | --- | --- |
| TC-AUTH-01 | FR-01 | Register with a new email | `201`, JWT and profile returned | Automated |
| TC-AUTH-02 | FR-01 | Register a duplicate email | `409` with a clear message | Automated |
| TC-AUTH-03 | FR-01 | Login with a wrong password | `401`; no token | Automated |
| TC-AUTH-04 | FR-02 | Read `/api/auth/me` with a token | Profile and role returned | Automated |
| TC-AUTH-05 | FR-02 | Read `/me` without a token | `401` | Automated |
| TC-AUTH-06 | FR-03 | Normal user calls an admin route | `403` | Automated |
| TC-AUTH-07 | FR-04 | Expired token in the SPA | Session cleared; sign-in shown | Manual |

## Discovery and events

| ID | Requirement | Scenario | Expected | Type |
| --- | --- | --- | --- | --- |
| TC-EVT-01 | FR-05 | List events | Only future events, ordered by start | Automated |
| TC-EVT-02 | FR-05 | Book a past event | `400`; no booking | Automated |
| TC-EVT-03 | FR-06 | Search by text, venue and category | Matching events only | Automated |
| TC-EVT-04 | FR-06 | Filter by min/max price | Inclusive range respected | Automated |
| TC-EVT-05 | FR-06 | Filter by start/end date | Only events inside the range | Automated |
| TC-EVT-06 | FR-07 | Sort by price ascending/descending | Correct order; no mutation | Frontend unit |
| TC-EVT-07 | FR-07 | Countdown labels | Today, tomorrow, days, weeks | Frontend unit |
| TC-EVT-08 | FR-08 | Save and unsave an event | Persists; Saved filter reflects it | Frontend + manual |
| TC-EVT-09 | FR-09 | Date tabs | Today/tomorrow/weekend/month narrow correctly | Frontend unit |
| TC-EVT-10 | FR-10 | Export calendar | Valid `.ics` envelope and UTC times | Frontend unit |
| TC-EVT-11 | FR-26 | Admin creates an event | `201`; appears in the list | Automated |
| TC-EVT-12 | FR-26 | Duplicate event code on create/update | `409` | Automated |
| TC-EVT-13 | FR-26 | Delete an event with booking history | `409`; event retained | Automated |
| TC-EVT-14 | FR-26 | Non-admin create/update/delete | `403` | Automated |
| TC-EVT-15 | FR-27 | Add seats with valid/invalid input | Capacity changes or `422` | Automated |
| TC-EVT-16 | FR-36 | Entry screens | No ticket price shown before selection | Manual |

## General admission

| ID | Requirement | Scenario | Expected | Type |
| --- | --- | --- | --- | --- |
| TC-GA-01 | FR-17 | Book valid tickets | `201`; seats reduced; price snapshot | Automated |
| TC-GA-02 | FR-17 | Overbook | `409`; availability unchanged | Automated |
| TC-GA-03 | FR-17 | Zero, negative or fractional tickets | `422` | Automated |
| TC-GA-04 | FR-18 | Cancel as owner | `200`; seats restored | Automated |
| TC-GA-05 | FR-18 | Cancel another user’s booking | `403` | Automated |
| TC-GA-06 | FR-18 | Cancel twice | `409` | Automated |
| TC-GA-07 | FR-18 | Cancel after the event starts | `400` | Automated |
| TC-GA-08 | FR-19 | Change the event price after booking | Historical total unchanged | Automated |
| TC-GA-09 | FR-20 | Read booking timestamps | UTC-aware ISO values | Automated |

## Reserved seating

| ID | Requirement | Scenario | Expected | Type |
| --- | --- | --- | --- | --- |
| TC-SEAT-01 | FR-11 | Open a reserved event | Shows, party size and seat map appear in order | Manual |
| TC-SEAT-02 | FR-12 | Seat map | Section, row, seat, tier and price present | Automated |
| TC-SEAT-03 | FR-12 | Theatre layout | 228 rectangular seats across three blocks | Automated |
| TC-SEAT-04 | FR-12 | Stadium layout | 196 circular-bowl seats and a central field | Automated |
| TC-SEAT-05 | FR-12 | Comedy layout | 66 half-circle seats facing a curved stage | Automated |
| TC-SEAT-06 | FR-12 | Conference/workshop | Straight rows and numbered seats | Automated |
| TC-SEAT-07 | FR-12 | Standing event | No seat map; general admission | Automated |
| TC-SEAT-08 | FR-13 | Smart Match together | Consecutive seats with a reason | Automated |
| TC-SEAT-09 | FR-13 | Best view / Aisle / Budget / Accessible | Valid seats and explained choice | Automated |
| TC-SEAT-10 | FR-13 | Invalid preference | `422` | Automated |
| TC-SEAT-11 | FR-14 | Create a hold | Seats become held for 10 minutes | Automated |
| TC-SEAT-12 | FR-14 | Duplicate or invalid seat in a hold | `409`/`422`; no partial hold | Automated |
| TC-SEAT-13 | FR-14 | Hold expires | Seats return to available | Automated |
| TC-SEAT-14 | FR-15 | Exceed max tickets | Rejected | Automated |
| TC-SEAT-15 | FR-16 | Confirm twice | Same booking; no duplicate | Automated |
| TC-SEAT-16 | FR-16 | Confirm with a declined card | Hold released; no booking | Automated |
| TC-SEAT-17 | FR-24 | Confirm success | One ticket code per seat | Automated |
| TC-SEAT-18 | FR-25 | Read another user’s booking/tickets | `403`/`404` | Automated |
| TC-SEAT-19 | FR-06 | Position pricing | Front/lower tiers cost more than rear/upper | Automated |
| TC-SEAT-20 | FR-28 | Publish a reserved show | Full layout created with capacity | Automated |
| TC-SEAT-21 | FR-28 | Duplicate show or unknown layout | `409`/`422` | Automated |
| TC-SEAT-22 | FR-17 | Legacy booking on a reserved event | Blocked with a clear error | Automated |

## Payments and admin

| ID | Requirement | Scenario | Expected | Type |
| --- | --- | --- | --- | --- |
| TC-PAY-01 | FR-21 | Success test card | Booking confirmed; payment succeeded | Automated |
| TC-PAY-02 | FR-21 | Decline test card | Error; no booking; hold released | Automated |
| TC-PAY-03 | FR-22 | Card formatting/validation | Luhn, expiry and CVV validated | Frontend + API |
| TC-PAY-04 | FR-22 | Stored payment data | Only last four and reference | Code review |
| TC-PAY-05 | FR-23 | Receipt | Total, reference, card ending and status | Manual |
| TC-ADM-01 | FR-29 | Admin overview | Revenue, bookings, seats sold, holds | Automated |
| TC-ADM-02 | FR-29 | Recent bookings and payments | Newest first; scoped to admin | Automated |
| TC-ADM-03 | FR-30 | Manage navigation | Admin only; API enforces it | Manual + automated |

## Experience and operations

| ID | Requirement | Scenario | Expected | Type |
| --- | --- | --- | --- | --- |
| TC-UX-01 | FR-31 | Open `/events/4` directly | SPA fallback serves the app | Manual |
| TC-UX-02 | FR-31 | Open `/bookings` and `/manage` directly | Correct screen, no 404 | Manual |
| TC-UX-03 | FR-32 | Browser Back from booking | Returns to event detail | Manual |
| TC-UX-04 | FR-32 | Browser Back from event | Returns to Discover | Manual |
| TC-UX-05 | FR-33 | Toggle theme and reload | Choice persists | Manual |
| TC-UX-06 | FR-34 | Pick a mood | Lineup and live signal change | Manual |
| TC-UX-07 | FR-35 | Keyboard-only dialog | Escape closes; focus is visible | Manual |
| TC-NFR-01 | NFR-03 | `/health` and `/ready` | Healthy app and database | Automated |
| TC-NFR-02 | NFR-06 | Request ID | Echoed in `X-Request-ID` | Automated |
| TC-NFR-03 | NFR-02 | Security headers | Headers present on responses | Automated |

## Evidence

- Backend automation: `backend/tests/test_api.py`, `test_seating.py`, `test_config.py`.
- Frontend automation: `frontend/src/lib/*.test.ts`.
- Manual checklist: [[03-test-plan#9. Manual E2E checklist]].
- Results: [`docs/test-report.md`](../test-report.md).
- Requirement mapping: [[06-traceability|Traceability]].
