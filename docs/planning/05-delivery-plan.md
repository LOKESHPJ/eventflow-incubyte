---
title: Delivery Plan
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - delivery/plan
---

# Delivery Plan

> [!summary]
> Build in vertical slices. For each rule: write a failing test, make the smallest change pass, then
> refactor with the suite green. The Git history is the receipt.

> [!info] Blueprint
> Start from [[00a-pre-project-spec|Pre-project specification]] and
> [[03a-pre-project-test-plan|Pre-project test plan]]. The principles that shape this plan are in
> [[01a-six-principles|The Six Incubyte Principles]].

## 1. Delivery approach

```mermaid
flowchart LR
    R[Requirement] --> T[Red test]
    T --> G[Green implementation]
    G --> F[Refactor]
    F --> D[Demo]
    D --> E[Evidence]
```

Principles:

- One behaviour per slice; no speculative layers.
- The API contract and its tests land together.
- UI follows the rule it displays; no fake states.
- Every slice ends with a runnable app, not a half-built branch.
- Documentation and screenshots are part of “done”.

## 2. Phases

| Phase | Outcome | Evidence |
| --- | --- | --- |
| 0 — Foundation | FastAPI app, config, database, health/readiness, CI skeleton | `fa1ec34`, `test_api.py` |
| 1 — Core domain | Auth, events, search, booking, cancellation, UTC | TDD slices below |
| 2 — Product UI | React SPA, discovery, details, bookings, admin workspace | `8f0b356`, `ab6ac60`, `a6c75ac` |
| 3 — Seat inventory | Shows, six layouts, holds, Smart Match, tickets, tier pricing | `d3f81ef`, `12205d4`, `2090680`, `9aa6243` |
| 4 — Commerce | Simulated payments, receipts, admin control room, theme, moods, routing | `7e72283`, `8404957` |
| 5 — Release | Docker, Render, seed, docs, screenshots, live deployment | `7cf55d5`, `45791f3` |

## 3. TDD slices (backend)

Run `backend\.venv\Scripts\python.exe scripts\verify_tdd.py` to reproduce every row.

| Slice | Red commit | Red result | Green commit | Green result | Refactor |
| --- | --- | --- | --- | --- | --- |
| Authentication | `de96c81` | 6 failed, 4 passed | `98444a3` | 10 passed | `4c6cee7` |
| Event management | `c74da4e` | 8 failed, 10 passed | `0c194e5` | 18 passed | `78dfaa8` |
| Search | `7ea16c2` | 2 failed, 18 passed | `86c2b86` | 20 passed | — |
| Booking | `4c7468c` | 7 failed, 20 passed | `5ed5b96` | 27 passed | — |
| Cancellation | `0464feb` | 3 failed, 27 passed | `6ad377b` | 30 passed | — |
| Booking details + UTC | `d24e7cf` | 2 failed, 30 passed | `4c57496` | 32 passed | `cba01cd` |

Frontend helper slices:

| Slice | Red commit | Green commit | Result |
| --- | --- | --- | --- |
| Currency, state and cancellation formatting | `3ca342c` | `8f0b356` | 3 passed |
| Sorting, countdowns and availability | `77ba7d3` | `ab6ac60` | 9 passed |
| Date filters and calendar export | `5048579` | `f45dd6f` | 21 passed |

## 4. Backlog

| Epic | Story | Status |
| --- | --- | --- |
| Identity | Register, login, profile, roles | Done |
| Discovery | List, search, filters, sort, save, date tabs | Done |
| Events | Detail, calendar export, admin CRUD | Done |
| Booking | General admission, cancellation, snapshots | Done |
| Seating | Shows, layouts, seat map, holds, Smart Match | Done |
| Pricing | Position-based tiers and hidden entry prices | Done |
| Payments | Simulated card, receipt, decline path | Done |
| Tickets | One code per seat, owner-only access | Done |
| Admin | Publish shows, control room, payments view | Done |
| Experience | Theme, moods, routing, accessibility | Done |
| Platform | Docker, Render, seed, CI, docs | Done |

## 5. Definition of Ready

- Requirement has an ID and acceptance criteria.
- The data shape and API contract are clear.
- Failure cases are listed.
- The test can be written without guessing.
- No missing dependency blocks the slice.

## 6. Definition of Done

- [x] Failing test written first for deterministic behaviour.
- [x] Implementation is the smallest change that passes.
- [x] Suite green; no unrelated test weakened.
- [x] Error paths return the documented status code.
- [x] UI reflects the real state; no fake success.
- [x] Documentation or screenshot updated when the surface changes.
- [x] Commit message explains the behaviour, not the file list.
- [x] CI green and the app still runs.

## 7. Milestones

### M1 — Core API (Day 1)

- Auth, events, search, booking, cancellation, UTC.
- 32 backend tests at the end of this milestone.
- TDD verifier proves the six slices.

### M2 — Product UI (Day 1)

- Discovery, event detail, booking dialog, My Bookings, admin workspace.
- Frontend helper tests and production build.
- Browser verification of the main journeys.

### M3 — Reserved seating (Day 2)

- Six layouts, seat map, holds, Smart Match, seat story and tickets.
- Position-based pricing and hidden entry prices.
- Reserved and standing flows both verified.

### M4 — Commerce and operations (Day 2)

- Simulated payments, receipts, payment records.
- Admin control room.
- Theme, moods and real URLs.

### M5 — Release (Day 2)

- Same-origin container, Render blueprint, first-boot seed.
- 58 backend + 36 frontend tests, 92% coverage.
- Live demo on Render Free.
- Planning vault, test report, screenshots and submission checklist.

## 8. Release checklist

- [x] Backend suite green
- [x] Frontend suite green
- [x] Production build green
- [x] TDD verifier 12/12
- [x] No secrets or local databases committed
- [x] Docker image serves API and SPA
- [x] Render deploy succeeds
- [x] Demo accounts seeded
- [x] Deep links and Back behaviour verified
- [x] README, docs and screenshots current
- [x] Tag `v1.7.0-seating` pushed
- [x] CI green on `master`

## 9. After release

| Priority | Item | Why |
| --- | --- | --- |
| P1 | Attach PostgreSQL to the free demo | Persist bookings across redeploys |
| P1 | Alembic migrations | Safe schema evolution |
| P2 | Rate limiting on auth | Brute-force protection |
| P2 | Refresh tokens | Longer, revocable sessions |
| P3 | Real PSP with webhooks/refunds | Production payments |
| P3 | Email/wallet ticket delivery | Complete the customer journey |

## 10. Working agreement

- Keep the app runnable after every commit.
- Prefer a smaller slice over a larger unfinished feature.
- Never hide a failure behind a retry or a mock.
- Record the trade-off when a shortcut is deliberate.
- Leave the repository cleaner than it was found.
