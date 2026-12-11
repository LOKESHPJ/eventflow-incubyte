---
title: Team Update
status: active
date: 2026-12-11
owner: Lokesh P J
tags:
  - project/eventflow
  - delivery/update
---

# Team Update — EventFlow v1.7.0

> [!summary]
> The product is built, tested, documented and live on Render’s free plan. The repository is clean
> and the TDD history is executable.

## Status

| Area | Status |
| --- | --- |
| Backend | ✅ 58 tests passing, 92% coverage |
| Frontend | ✅ 36 tests passing, production build green |
| TDD history | ✅ 12/12 red/green states verified |
| CI | ✅ green on `master` |
| Public demo | ✅ <https://eventflow-incubyte.onrender.com> |
| Documentation | ✅ README, architecture, test report, planning vault |
| Repository | ✅ clean, tagged `v1.7.0-seating` |

## What was delivered

- Authentication with JWT and role guards.
- Discovery with search, filters, date tabs, saved events and moods.
- Reserved seating with six layouts, seat maps, Smart Match and a seat story.
- Ten-minute holds, idempotent confirmation and one ticket per seat.
- Position-based pricing with hidden entry prices.
- Simulated payments with success and decline paths, receipts and admin records.
- General admission for standing events.
- Admin event management and control-room metrics.
- Real URLs, browser Back, dark/light theme and accessibility.
- Same-origin Docker image, Render deployment, first-boot seed and CI.

## What changed most recently

- Removed the import-time `drop_all` that wiped the Render database on boot.
- Demo accounts and the catalogue are restored on first boot without touching other accounts.
- Added `SEED_DEMO=1` and a generated `JWT_SECRET` to the free Render service.
- Remapped every TDD commit reference after the history rewrite; the verifier now passes 12/12.
- Added this Obsidian planning vault and the live URL to the docs.

## Review in 10 minutes

1. Open [[00-project-home|Project home]].
2. Read [[01-product-spec|the product spec]] and [[03-test-plan|test plan]].
3. Open [[06-traceability|traceability]] and follow one requirement.
4. Run:

   ```powershell
   cd C:\Users\acer\eventflow-incubyte
   backend\.venv\Scripts\python.exe scripts\verify_tdd.py
   ```

5. Open the live demo and sign in with `user@eventflow.dev` / `UserFlow2026!`.
6. Open `/manage` as `admin@eventflow.dev` / `EventFlow2026!`.

## Risks and limitations

- Render Free sleeps; the first request can take up to a minute.
- The free demo uses SQLite inside the container, so data resets on redeploy and is seeded again.
- PostgreSQL concurrency is not exercised by an automated multi-writer test.
- Payments are simulated; there is no PSP, refund or webhook.

## Next

| Priority | Item |
| --- | --- |
| P1 | Attach PostgreSQL and add Alembic migrations for persistent data |
| P2 | Add rate limiting and refresh tokens |
| P2 | Add a PostgreSQL concurrency test |
| P3 | Real PSP and email/wallet ticket delivery |

## Ask

If you review this, focus on the three things that matter most:

1. Are the booking and hold invariants correct?
2. Is the test evidence convincing and reproducible?
3. Is the free deployment limitation acceptable for a demo?

Feedback is tracked in [`docs/feedback-log.md`](../feedback-log.md).
