---
title: P2 — Extreme Ownership
principle: P2
status: active
tags:
  - project/eventflow
  - principle
---

# P2 — Extreme Ownership

> *Pick it up, own it to production, including when it breaks.*

## What it means

If it is deployed, it has a health check, a failure mode and a documented limit. “Works locally” is
not ownership.

## On EventFlow

- `/health` and `/ready` separate process health from database readiness.
- Request IDs, timing logs and security headers are part of the service.
- The free Render limit is written down: cold starts and SQLite reset on redeploy.
- When the Render database was wiped by an import-time `drop_all`, the root cause was fixed and demo
  accounts were made recoverable on boot.

## Evidence

- `backend/app/main.py`
- `DEPLOYMENT.md`
- [[07-risk-register#R-04 — Free hosting durability|R-04 free hosting risk]]
- [[09-team-update|Team update]]

## Review question

What happens at 2am if the database is unavailable or the free instance is asleep?

Back to [[Home]] · [[01a-six-principles|All six principles]]
