# TDD Evidence

This repository is built as executable slices: a `test:` commit that fails, a `feat:` commit that
turns it green, and a `refactor:` commit where the cleanup earned its place. The table below is the
receipt. Every count was produced by checking out the commit in an isolated worktree and running
`pytest -q`.

## Red → Green → Refactor

| Slice | Red commit | Red result | Green commit | Green result | Refactor |
| --- | --- | --- | --- | --- | --- |
| Authentication | `99fcac9` | 6 failed, 4 passed | `f2c4f6f` | 10 passed | `f115bd0` |
| Event management | `710ad07` | 8 failed, 10 passed | `8080e24` | 18 passed | `9e0d1af` |
| Search | `92d358b` | 2 failed, 18 passed | `3e777d6` | 20 passed | — |
| Booking | `8d87706` | 7 failed, 20 passed | `2d1427f` | 27 passed | — |
| Cancellation | `4ad1715` | 3 failed, 27 passed | `109dc95` | 30 passed | — |
| Booking details + UTC | `b0274e3` | 2 failed, 30 passed | `6a26597` | 32 passed | `c9206d5` |
| Frontend helpers | `89e15b7` | module missing | `45c32eb` | 3 passed | — |
| Event-view helpers | `cfbed67` | module missing | `d8e171a` | 9 passed | — |
| Date + calendar helpers | `cf87e06` | module missing | `7e4cc35` | 21 passed | — |

The backend refactors are real behaviour-preserving changes:

- `f115bd0` — one `normalize_email` instead of duplicated lowercase logic.
- `9e0d1af` — one `get_event_or_404` instead of three repeated lookups.
- `c9206d5` — one `as_utc` in `app/timeutils.py` instead of duplicated timezone code.

## Verify it yourself

Run the verifier from the repository root with the backend virtual environment:

```bash
# Windows
backend\.venv\Scripts\python.exe scripts\verify_tdd.py

# macOS / Linux
backend/.venv/bin/python scripts/verify_tdd.py
```

The script creates a temporary Git worktree for each commit, runs the suite, checks the expected
failure/pass counts, prints a table and removes the worktree. It exits non-zero if any slice is not
what this document claims.

Manual spot check:

```bash
git worktree add --detach /tmp/red 710ad07
cd /tmp/red/backend && pytest -q      # 8 failed, 10 passed

git worktree add --detach /tmp/green 8080e24
cd /tmp/green/backend && pytest -q    # 18 passed
```

## Why this matters

A green test suite proves the code works now. A red commit proves the test **could** have caught the
behaviour before it existed. The second is what makes the first trustworthy.

## What is not covered

- PostgreSQL concurrency (SQLite is not representative). The conditional update is covered
  logically, not under a real multi-writer database.
- Cross-browser visual regression and load testing.
- The frontend red commits fail at import time because the helper module does not exist yet; that
  is the intended red state, and the green commit is verified with `npm test` and `npm run build`.

Those gaps are deliberate and listed in [`architecture.md`](architecture.md#future-work).
