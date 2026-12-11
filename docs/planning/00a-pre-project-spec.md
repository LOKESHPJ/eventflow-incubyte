---
title: Pre-Project Specification — Baseline
status: baseline
version: 0.1
baseline_date: 2026-12-10
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - spec/baseline
  - status/baseline
---

# Pre-Project Specification — Baseline 0.1

> [!info] Document control
> **Baseline date:** 10 December 2026 · **Owner:** Lokesh P J · **Status:** baseline accepted
>
> This is the project-start blueprint. It captures the assessment brief, the scope decisions made at
> kickoff and the acceptance criteria the build would be judged against. It is maintained as a living
> baseline: implementation evidence is linked, not rewritten. The full requirement catalogue is in
> [[01-product-spec|the product spec]].

## 1. Purpose

Build a production-minded event ticketing product for the Incubyte TDD kata. The product must let a
customer discover an event, choose a seat where the venue supports it, pay, receive a ticket and
manage the booking, while an operator can publish events and see the commercial picture.

The delivery must demonstrate the six principles in [[01a-six-principles|The Six Incubyte Principles]],
especially test-first engineering and a Git history that proves it.

## 2. Business context

| Question | Baseline answer |
| --- | --- |
| Who is the customer? | A person looking for a worthwhile event and a trustworthy checkout |
| Who is the operator? | An admin who publishes events and watches sales |
| What is the core transaction? | Reserve inventory → pay → issue a ticket |
| What must never happen? | Double selling, hidden totals, card data leakage, fake test evidence |
| What is the demo constraint? | No real payments, no email delivery, no production infrastructure spend |
| How is quality judged? | Executable tests, a reproducible TDD history and a working public demo |

## 3. Goals

1. Make discovery fast and legible.
2. Make seat choice explicit: section, row, seat, tier and price.
3. Prevent double selling with server-side holds.
4. Make checkout believable without processing real money.
5. Give operators a control room, not just CRUD.
6. Keep the code and history reviewable by another engineer.
7. Ship a live, same-origin demo.

## 4. Success criteria

| Area | Baseline target | Final result |
| --- | --- | --- |
| Backend tests | 40+ | **58 passed** |
| Frontend tests | 15+ | **36 passed** |
| Coverage | 90%+ | **92%** |
| TDD evidence | Reproducible red/green | **12/12 states** |
| Critical journeys | Discovery, booking, payment, cancel, admin | **All verified** |
| Public demo | One URL, deep links work | **Live on Render Free** |
| AI disclosure | Public ChatGPT link | **Disclosed** |
| Secrets | None committed | **Clean** |

## 5. Scope

### In scope — baseline

- Registration, login, current profile and admin role.
- Event listing, search, venue/category/price/date filters, sorting and countdowns.
- Event detail, calendar export and saved events.
- General-admission booking with atomic capacity updates.
- Booking history, cancellation eligibility and price snapshots.
- Admin event CRUD, add seats and role guards.
- UTC storage and local rendering.
- Automated tests, CI and documented setup.

### Scope decisions made at kickoff

These were added as quality scope because they make the product real rather than a CRUD demo:

| Decision | Why it is in scope |
| --- | --- |
| Reserved seating | The brief is about tickets; a real venue needs a seat, not only a count |
| Six venue layouts | Different venues have different physical inventory |
| Server-side holds | A seat cannot be promised until payment |
| Smart Match | Customers need help choosing, not just a grid |
| Position-based pricing | Front rows and lower bowls are worth more |
| Simulated payments | Checkout and receipts are part of the customer journey |
| Admin control room | Operators need revenue, bookings, holds and payments |
| Real URLs | Back, refresh and sharing must behave like a website |
| Dark/light theme + moods | Discovery should feel like a product, not a form |

### Out of scope

- Real payment processing, refunds, payouts or PCI scope.
- Email/SMS/wallet delivery and QR scanning.
- Arbitrary venue-map editing.
- Multi-tenant organisations and fine-grained permissions.
- Native mobile apps.
- Load, soak and penetration testing.

## 6. Personas and journeys

| Persona | Job to be done | Baseline journey |
| --- | --- | --- |
| Guest | Find something worth leaving the house for | Discover → event detail → sign in |
| Customer | Reserve a specific seat and get a ticket | Showtime → party → seats → hold → pay → tickets |
| Returning customer | See or cancel a booking | My bookings → detail → cancel |
| Operator | Publish a show and watch sales | Manage → create/publish → control room |

Detailed journeys: [[01-product-spec#5. Core journeys]].

## 7. Assumptions

- The assessment is evaluated on both product quality and engineering evidence.
- A demo may use simulated payments as long as it is clearly labelled.
- SQLite is acceptable for local development; PostgreSQL is the production target.
- The reviewer can run the tests and the TDD verifier locally.
- A free hosting tier is acceptable for the public demo if its limits are documented.
- Demo accounts and seeded events are acceptable for a portfolio product.

## 8. Constraints

- No real card data or charges.
- No paid infrastructure required to demonstrate the product.
- One repository, one deployable artifact.
- AI usage must be disclosed with a public conversation link.
- Every AI-assisted commit carries a co-author trailer.
- The TDD history must be executable, not just described.
- Written artefacts must be readable on GitHub as well as in Obsidian.

## 9. Requirements baseline

The baseline groups the brief into epics. Each epic has acceptance criteria that must be demonstrable.

| ID | Epic | Baseline acceptance criteria | Full detail |
| --- | --- | --- | --- |
| B-01 | Identity | Register, login, profile; wrong password `401`; admin guard `403` | FR-01 → FR-04 |
| B-02 | Discovery | Future events; text/venue/category/price/date filters; sorting; saved | FR-05 → FR-10 |
| B-03 | Event detail | Venue, time, policies, availability; calendar export; deep link | FR-05, FR-10, FR-31 |
| B-04 | Party-first flow | Showtime → party size → seats → hold → checkout → tickets | FR-11 |
| B-05 | Reserved seating | Seat map with section/row/seat/tier/price; Smart Match | FR-12 → FR-15 |
| B-06 | Holds | Ten minutes; owner-only; expiry; no double selling; idempotent confirm | FR-14 → FR-16 |
| B-07 | General admission | No map; atomic capacity; overbooking `409` | FR-17 |
| B-08 | Cancellation | Owner-only; future only; seats restored; double cancel `409` | FR-18 |
| B-09 | Pricing | Position tiers; price snapshot; hidden entry prices | FR-19, FR-36 |
| B-10 | Payments | Success/decline test cards; receipt; no card storage | FR-21 → FR-23 |
| B-11 | Tickets | One code per reserved seat; owner-only detail | FR-24 → FR-25 |
| B-12 | Admin | Event CRUD; add seats; publish shows; control room | FR-26 → FR-30 |
| B-13 | Experience | Real URLs; Back; themes; moods; accessibility | FR-31 → FR-35 |
| B-14 | Platform | Health/readiness; UTC; Docker; Render; CI | NFR-01 → NFR-09 |

## 10. Non-functional baseline

| ID | Requirement | Baseline measure |
| --- | --- | --- |
| NFR-01 | No overselling | Concurrent booking tests; conditional updates |
| NFR-02 | Security | Argon2, JWT, guards, headers, no stored card data |
| NFR-03 | Reliability | Health and readiness probes; explicit error codes |
| NFR-04 | Testability | Every rule has a test or a documented manual check |
| NFR-05 | Accessibility | Labels, dialog roles, Escape, focus, skip link |
| NFR-06 | Observability | Request ID, timing logs, structured errors |
| NFR-07 | Performance | Sub-second catalog and seat-map responses on demo data |
| NFR-08 | Portability | SQLite locally; PostgreSQL in Compose/Render |
| NFR-09 | Deployability | One same-origin container; deep links work |

## 11. Test strategy at baseline

The full plan is [[03a-pre-project-test-plan|the pre-project test plan]]. The baseline commitments:

- Test-first for deterministic backend behaviour.
- API-level tests for database-backed rules.
- Frontend unit tests for calculations and formatting.
- Manual browser checks for the end-to-end journey, theme and accessibility.
- A verifier that checks out red/green commits.
- CI on every push: backend tests + coverage, frontend tests + build.

## 12. Delivery approach

```mermaid
flowchart LR
    B[Brief] --> S[Baseline spec]
    S --> P[Six principles]
    P --> T[Test plan]
    T --> R[Red test]
    R --> G[Green implementation]
    G --> F[Refactor]
    F --> E[Evidence]
    E --> D[Demo]
    D --> L[Live release]
```

Work is sliced vertically. Each slice ends with a runnable app and a test that fails before the
implementation. The Git history is the receipt; see [[05-delivery-plan|Delivery plan]].

## 13. Risks at baseline

| Risk | Baseline response |
| --- | --- |
| Scope grows beyond the kata | Explicit non-goals; ship the core first; document extras |
| Tests become theatre | Red/green verification and no mock-only assertions |
| Seat concurrency is wrong | Holds + row locks + conditional updates + tests |
| Timezone drift | Store UTC; test the UI; serialize explicitly |
| Payment demo is mistaken for real | Clear simulation copy and test cards only |
| Free hosting is unstable | Document cold starts and data reset; seed on boot |
| AI disclosure is incomplete | Public ChatGPT link and co-author trailers |

Full register: [[07-risk-register|Risk register]].

## 14. Sign-off gates

| Gate | Question | Evidence required |
| --- | --- | --- |
| G1 — Baseline | Is the scope and test strategy agreed? | This note + test plan |
| G2 — Core API | Do auth, events, booking and cancellation pass? | Red/green commits, 32 tests |
| G3 — Seating | Do holds and layouts behave correctly? | Seating tests, screenshots |
| G4 — Commerce | Do payment, tickets and admin work? | API + browser evidence |
| G5 — Release | Is CI green, docs current, demo live? | Tag, CI run, live URL |

## 15. Change log

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 2026-12-10 | Baseline from the assessment brief and kickoff scope |
| 1.0 | 2026-12-11 | Reconciled with the shipped implementation and final evidence |

## 16. Start here

- [[01a-six-principles|The six principles]]
- [[03a-pre-project-test-plan|Pre-project test plan]]
- [[10-project-graph.canvas|Project graph]]
- [[01-product-spec|Full product spec]]
- [[06-traceability|Traceability]]
