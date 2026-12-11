---
title: Risk Register
status: active
version: 1.0
owner: Lokesh P J
last_reviewed: 2026-12-11
tags:
  - project/eventflow
  - delivery/risks
---

# Risk Register

> [!summary]
> Known risks, their impact and the mitigation currently in place. “Open” means the mitigation is
> acceptable for the demo; “monitor” means it should be revisited before production.

| ID | Risk | Likelihood | Impact | Mitigation | Status |
| --- | --- | --- | --- | --- | --- |
| R-01 | Two customers book the same reserved seat | Medium | High | Server-side holds, row locks, conditional transitions, idempotent confirm | Mitigated |
| R-02 | A hold expires while the customer is paying | Medium | Medium | Server countdown, explicit expiry, clear reselect message, released inventory | Mitigated |
| R-03 | Duplicate confirmation creates two bookings | Low | High | Idempotency key and a one-time claim on the hold | Mitigated |
| R-04 | Free Render instance wipes SQLite on redeploy | High | Medium | First-boot seed restores demo data and accounts; documented as a demo limit | Monitor |
| R-05 | Free Render cold start looks like a broken login | High | Low | README/DEPLOYMENT note the 50-second wake-up; retry once | Monitor |
| R-06 | SQLite does not prove PostgreSQL concurrency | Medium | Medium | Conditional updates tested logically; PostgreSQL is the production target | Open |
| R-07 | Simulated payment mistaken for a real PSP | Low | Medium | Prominent “simulated” copy, test cards only, no card storage | Mitigated |
| R-08 | Timezone drift between API and UI | Medium | High | UTC-aware serializer, regression test, local rendering | Mitigated |
| R-09 | Admin data leaks into a normal user view | Low | High | Server-side `admin_user` guard, role-derived navigation | Mitigated |
| R-10 | Seat-map geometry overlaps labels on small screens | Medium | Low | Responsive SVG, tested layouts, screenshots | Mitigated |
| R-11 | Secrets committed to Git | Low | High | `.gitignore`, generated `JWT_SECRET`, demo credentials only | Mitigated |
| R-12 | Scope creep beyond the kata | Medium | Medium | Explicit non-goals, release tag, backlog after release | Controlled |
| R-13 | Accessibility gaps in dialogs | Medium | Medium | Roles, labels, Escape, focus rings, skip link, manual pass | Mitigated |
| R-14 | Documentation drifts from code | Medium | Medium | Living spec, traceability matrix, test report, TDD verifier | Monitor |
| R-15 | Single maintainer bus factor | Medium | Medium | README, architecture, ADRs, run scripts and this vault | Monitor |

## Detailed notes

### R-01 — Double selling

The critical invariant is that a seat can be in at most one active hold or booking. The database
enforces uniqueness on `(show_id, seat_id)`, and the service checks status before claiming rows.
Confirmation claims the hold once; a retry returns the existing booking.

### R-04 — Free hosting durability

Render’s free web service has an ephemeral filesystem. A redeploy starts a new container with an
empty SQLite database. `SEED_DEMO=1` rebuilds the demo catalogue and demo accounts on first boot, so
the demo is never empty. This is acceptable for a public demo but not for real customer bookings.
The tracked `render.yaml` can attach PostgreSQL when persistence matters.

### R-06 — Real database concurrency

The general-admission path uses one conditional `UPDATE ... WHERE seats_available >= n` and checks
`rowcount`. The reserved path uses row-level locking and a one-time hold claim. SQLite serializes
writes, so the logic is covered but the multi-writer behaviour still needs a PostgreSQL test.

### R-14 — Documentation drift

The TDD evidence previously referenced pre-rewrite commit hashes. Those references were remapped to
the current history and `verify_tdd.py` now passes 12/12. Treat the verifier, not prose, as the source
of truth.

## Review cadence

- Review before every release tag.
- Update when a new failure mode is discovered.
- Close a risk only when a test or operational control proves the mitigation.
