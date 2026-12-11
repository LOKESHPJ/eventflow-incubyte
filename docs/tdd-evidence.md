# TDD Evidence

This repository is built as executable slices: a `test:` commit that fails, a `feat:` commit that
turns it green, and a `refactor:` commit where the cleanup earned its place. The table below is the
receipt. Every count was produced by checking out the commit in an isolated worktree and running
`pytest -q`.

## Red → Green → Refactor

| Slice | Red commit | Red result | Green commit | Green result | Refactor |
| --- | --- | --- | --- | --- | --- |
| Authentication | `de96c81` | 6 failed, 4 passed | `98444a3` | 10 passed | `4c6cee7` |
| Event management | `c74da4e` | 8 failed, 10 passed | `0c194e5` | 18 passed | `78dfaa8` |
| Search | `7ea16c2` | 2 failed, 18 passed | `86c2b86` | 20 passed | — |
| Booking | `4c7468c` | 7 failed, 20 passed | `5ed5b96` | 27 passed | — |
| Cancellation | `0464feb` | 3 failed, 27 passed | `6ad377b` | 30 passed | — |
| Booking details + UTC | `d24e7cf` | 2 failed, 30 passed | `4c57496` | 32 passed | `cba01cd` |
| Frontend helpers | `3ca342c` | module missing | `8f0b356` | 3 passed | — |
| Event-view helpers | `77ba7d3` | module missing | `ab6ac60` | 9 passed | — |
| Date + calendar helpers | `5048579` | module missing | `f45dd6f` | 21 passed | — |

The backend refactors are real behaviour-preserving changes:

- `4c6cee7` — one `normalize_email` instead of duplicated lowercase logic.
- `78dfaa8` — one `get_event_or_404` instead of three repeated lookups.
- `cba01cd` — one `as_utc` in `app/timeutils.py` instead of duplicated timezone code.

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
git worktree add --detach /tmp/red c74da4e
cd /tmp/red/backend && pytest -q      # 8 failed, 10 passed

git worktree add --detach /tmp/green 0c194e5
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
