---
title: The Six Incubyte Principles
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - principles
  - culture
---

# The Six Incubyte Principles

> [!quote]
> “Every company has values on a wall. We hire on ours.”
>
> These are not decoration. Each principle has an operating rule, a place in the delivery process
> and evidence in the repository.

```mermaid
mindmap
  root((EventFlow))
    Quality with Pragmatism
      Test-first
      Smallest correct change
      No fake tests
    Extreme Ownership
      Runbook
      Observability
      Known limits
    Proactive Collaboration
      Small commits
      ADRs
      Traceability
    Active Pursuit of Mastery
      New stack
      Refactors
      Design system
    Feedback
      Browser checks
      Bug fixes
      Risk register
    Ecstatic Customers
      Clear totals
      Accessible UI
      No fake urgency
```

## P1 — Relentless Pursuit of Quality with Pragmatism

> *High standards, without analysis paralysis.*

**Operating rule:** write the smallest failing test for the behaviour, make the smallest correct change,
then refactor only when it removes real duplication.

**How EventFlow applies it**

- Every brief rule has a test, including unhappy paths: overbooking, duplicate codes, expired holds,
  declined cards and owner-only access.
- Concurrency is handled with one conditional `UPDATE` and checked `rowcount`, not a speculative
  locking layer.
- The TDD verifier checks out each red and green commit and proves the counts. A green suite alone is
  not accepted as evidence.
- Coverage is 92% because the rules are covered, not because a badge was chased.

**Evidence:** [[05-delivery-plan#3. TDD slices (backend)]], [`test-report.md`](../test-report.md),
`scripts/verify_tdd.py`.

## P2 — Extreme Ownership

> *Pick it up, own it to production, including when it breaks.*

**Operating rule:** if it is deployed, it has a health check, a failure mode and a documented limit.

**How EventFlow applies it**

- `/health` and `/ready` separate process health from database readiness.
- Request IDs, timing logs and security headers are part of the service.
- The live deployment has a known free-tier limitation: it sleeps and uses SQLite. That limitation
  is documented in [[07-risk-register|the risk register]], not hidden.
- When the Render database was being wiped by an import-time `drop_all`, the root cause was fixed and
  the demo accounts were made recoverable on boot.

**Evidence:** `backend/app/main.py`, `DEPLOYMENT.md`, [[07-risk-register#R-04 — Free hosting durability]].

## P3 — Proactive Collaboration

> *Remote work is a team sport. We pair every day.*

**Operating rule:** leave enough context that another engineer can review, run and challenge the work
without asking you first.

**How EventFlow applies it**

- Small, descriptive commits; separate test and implementation commits.
- ADRs for the decisions that would otherwise be re-litigated: routing, holds, payments, hosting,
  pricing.
- A traceability matrix links requirement → code → test → evidence.
- The planning vault, README, run scripts and PR template are part of the deliverable.

**Evidence:** [[08-decisions/adr-001-react-router|ADR-001]], [[06-traceability|Traceability]],
`CONTRIBUTING.md`.

## P4 — Active Pursuit of Mastery

> *Learn the rules, bend them, then master them.*

**Operating rule:** use the hard problem to learn something reusable, then write down the trade-off.

**How EventFlow applies it**

- Built a full reserved-seating domain: venues, sections, seats, show seats, holds, booking items and
  tickets.
- Modelled six physical layouts, including a circular stadium bowl and a half-circle comedy arc.
- Added tier pricing, a controlled state machine and idempotent confirmation.
- Refactored email normalization, event lookup and UTC handling once the duplication was real.
- Documented the architecture and decision records instead of leaving knowledge in the code.

**Evidence:** [[02-technical-spec|Technical spec]], [[05-delivery-plan#5. Definition of Done|Definition of Done]],
`docs/architecture.md`.

## P5 — Give, Invite, and Act on Feedback

> *Feedback happens daily, not once a year in a review.*

**Operating rule:** when feedback exposes a defect, add the failing test first, fix it, and record
what changed.

**How EventFlow applies it**

- The browser check found a timezone drift; the UTC regression test came before the fix.
- A self-review found the admin view could inherit a public filter; the admin list now loads
  unfiltered.
- After the privacy history rewrite, every TDD commit reference went stale. The feedback was acted
  on: the hashes were remapped and the verifier now passes 12/12.
- The free Render deployment exposed a database-wipe bug; the fix removed the import-time drop and
  restored demo accounts on boot.

**Evidence:** [`feedback-log.md`](../feedback-log.md), [[07-risk-register|Risk register]].

## P6 — Create Ecstatic Customers

> *Our first client from 2020 is still with us.*

**Operating rule:** remove ambiguity before the customer has to ask.

**How EventFlow applies it**

- Prices are hidden on entry screens but explicit at seat selection, hold and checkout.
- The seat story explains section, row, view score and togetherness.
- Sold-out, expired-hold and declined-card states are clear and recoverable.
- No fake urgency, no hidden fees, no real card data.
- Keyboard access, labelled dialogs, Escape-to-close and a skip link are part of the product.

**Evidence:** screenshots 09–14, 25–26, [[04-test-cases#Experience and operations|Experience test cases]].

## Principle notes

Each principle has its own node in the graph, with its operating rule and evidence:

- [[P1-quality-with-pragmatism|P1 — Relentless Pursuit of Quality with Pragmatism]]
- [[P2-extreme-ownership|P2 — Extreme Ownership]]
- [[P3-proactive-collaboration|P3 — Proactive Collaboration]]
- [[P4-active-pursuit-of-mastery|P4 — Active Pursuit of Mastery]]
- [[P5-feedback|P5 — Give, Invite, and Act on Feedback]]
- [[P6-ecstatic-customers|P6 — Create Ecstatic Customers]]

## Principle → requirement → test

| Principle | Primary requirements | Test evidence |
| --- | --- | --- |
| P1 Quality | FR-01 → FR-30, NFR-01 | 58 backend + 36 frontend tests, TDD verifier |
| P2 Ownership | NFR-02, NFR-03, NFR-06 | Health/readiness, headers, request ID, deployment docs |
| P3 Collaboration | NFR-09 | ADRs, traceability, README, run scripts |
| P4 Mastery | FR-11 → FR-20 | Six layouts, holds, pricing, payment simulation |
| P5 Feedback | All | Feedback log, regression tests, risk register |
| P6 Customers | FR-31 → FR-36 | UX, accessibility, pricing clarity, live demo |

## What we will not do

- No fake urgency or invented scarcity.
- No hidden fees at checkout.
- No real card data in a demo.
- No test that only asserts a mock was called.
- No claim that a red/green history exists unless the verifier can reproduce it.
- No “it works on my machine” release note.

## Review questions

1. Which principle is easiest to fake in this project, and where is the proof it was real?
2. Which requirement would you cut first if the deadline moved, and why?
3. Where is the biggest remaining quality risk?

Start at [[00-project-home|Project home]] or open the [[10-project-graph.canvas|project graph]].
