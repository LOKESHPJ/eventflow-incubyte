# The Six Principles, Mapped to Evidence

Incubyte's principles are not slogans on this project; each one points at something a reviewer can
run, read or click.

---

## 1. Relentless Pursuit of Quality with Pragmatism

> *High standards, without analysis paralysis.*

**What I did**

- Built every backend behaviour as a failing test first, then the smallest implementation, then a
  refactor only when it removed real duplication.
- Reached 58 backend tests and 92% line coverage without chasing 100% for its own sake.
- Solved concurrency with one conditional `UPDATE` instead of a locking layer the kata does not
  need.
- Kept the code readable: feature routers, one responsibility per module, typed contracts.

**Where to look**

- [`tdd-evidence.md`](tdd-evidence.md) — red/green table and verifier script.
- [`test-report.md`](test-report.md) — 58 tests, coverage table, manual checks.
- `backend/app/routers/bookings.py` — the atomic seat rule.

**What I would improve**

PostgreSQL concurrency tests and a real load test. Pragmatism is not an excuse to skip the hard
verification; it is a reason to do the cheapest correct one first.

---

## 2. Extreme Ownership

> *Pick it up, own it to production, including when it breaks.*

**What I did**

- Owned the whole path: UI, API, database, auth, tests, CI, runbook and the failure modes.
- Added `/health` and `/ready` (with a real `SELECT 1`), request IDs, timing logs and security
  headers so a failure can be seen rather than guessed.
- Found and fixed a timezone bug that only appeared through the UI, and wrote the regression test
  first.
- Documented what is *not* done: no public deployment, no PostgreSQL concurrency test, no refresh
  tokens. Ownership includes the limits.

**Where to look**

- [`architecture.md`](architecture.md#quality-attributes) — quality attributes and trade-offs.
- [`../DEPLOYMENT.md`](../DEPLOYMENT.md) — runbook, accounts, restart steps.
- [`ai-collaboration.md`](ai-collaboration.md#2-ai-introduced-a-timezone-bug-and-a-test-caught-it) —
  the bug and the fix.

**What I would improve**

A real incident runbook with escalation and a rollback drill. The local runbook is the seed, not the
finished practice.

---

## 3. Proactive Collaboration

> *Remote work is a team sport. We pair every day.*

**What I did**

- Kept commits small enough to review in one sitting and wrote messages that explain the *why*, not
  just the *what*.
- Added a pull-request template that asks for the red test, the green result, error cases and
  feedback addressed.
- Added issue forms for bugs and features so a report contains reproduction steps and acceptance
  criteria.
- Wrote [`../CONTRIBUTING.md`](../CONTRIBUTING.md) with the branch, commit, review and pairing
  workflow, so another developer can join without a call.
- Kept the AI collaboration log honest — collaboration includes being clear about how the work was
  produced.

**Where to look**

- [`../.github/pull_request_template.md`](../.github/pull_request_template.md)
- [`../.github/ISSUE_TEMPLATE/`](../.github/ISSUE_TEMPLATE/)
- [`../CONTRIBUTING.md`](../CONTRIBUTING.md)

**What I would improve**

Run an actual pair session on the next slice: driver/navigator, swap every 25 minutes, one red test
per turn. The workflow is ready for it.

---

## 4. Active Pursuit of Mastery

> *Learn the rules, bend them, then master them.*

**What I did**

- Learned the rules first: TDD, the brief's business rules, HTTP semantics, JWT, SQL transactions.
- Bent them where the context justified it: one conditional update instead of an ORM read-check;
  UTC normalization at the schema boundary; component boundaries that follow behaviour.
- Refactored three times after green, not during red.
- Kept a dated [`engineering-journal.md`](engineering-journal.md) and a
  [`interview-guide.md`](interview-guide.md) so the learning is transferable.

**Where to look**

- Commits `f115bd0`, `9e0d1af`, `c9206d5` — behaviour-preserving refactors.
- [`architecture.md`](architecture.md#key-decisions) — decisions and trade-offs.
- [`engineering-journal.md`](engineering-journal.md) — dated log and next steps.

**What I would improve**

Learn PostgreSQL isolation behaviour properly and add a property-based test for seat arithmetic.
Mastery is visible in the questions I still have, not only the code I shipped.

---

## 5. Give, Invite, and Act on Feedback

> *Feedback happens daily, not once a year in a review.*

**What I did**

- Kept a real [`feedback-log.md`](feedback-log.md): brief gaps, browser findings, failing tests,
  review comments and the change each one caused.
- Made feedback cheap: issue templates, a PR checklist, a runbook and tests that fail with a
  readable message.
- Acted on the assessment and JD directly — admin UI, filters, booking dialog, cancellation rules,
  TDD history, screenshots, test report and AI disclosure all came from feedback.
- Invited review in the README and kept the limitations visible.

**Where to look**

- [`feedback-log.md`](feedback-log.md)
- [`../.github/pull_request_template.md`](../.github/pull_request_template.md)
- [`assessment-compliance.md`](assessment-compliance.md)

**What I would improve**

Ask a teammate to review the backend before submission and add their comments to the log. Feedback
from a real reviewer is worth more than self-review.

---

## 6. Create Ecstatic Customers

> *Our first client from 2020 is still with us.*

**What I did**

- Made the booking path obvious: quick category chips, sorting, countdowns, availability signals,
  a total before confirmation, and cancellation only when it is genuinely possible.
- Designed for the unhappy paths too: sold-out and started events, expired sessions returning to
  sign-in, clear API errors, empty states with a next action.
- Made it accessible: labelled controls, dialog semantics, Escape-to-close, skip link, focus rings,
  reduced-motion support.
- Showed the result rather than describing it: eight screenshots in
  [`screenshots/`](screenshots/).

**Where to look**

- [`screenshots/`](screenshots/) — login, discover, booking, bookings, admin, create event.
- `frontend/src/components/Discover.tsx` — quick filters, sort, countdowns, availability.
- `frontend/src/components/Bookings.tsx` — status, cancellation eligibility, void state.

**What I would improve**

Add booking confirmation email/SMS, calendar export and a shareable event link. Delight usually
lives one step after the transaction.

---

## Quick verification map

| Principle | Run / open |
| --- | --- |
| Quality | `backend\.venv\Scripts\python.exe scripts\verify_tdd.py` |
| Ownership | `GET /ready`, `GET /health`, `DEPLOYMENT.md` |
| Collaboration | `CONTRIBUTING.md`, PR and issue templates |
| Mastery | refactor commits, `architecture.md`, `engineering-journal.md` |
| Feedback | `docs/feedback-log.md`, PR checklist |
| Customers | screenshots, quick filters, booking/cancel flows |
