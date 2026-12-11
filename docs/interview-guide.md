# Interview Guide

A short map from likely interview questions to concrete evidence in this repository.

## "Walk me through the architecture."

React SPA → FastAPI routers → SQLAlchemy models → SQLite locally / PostgreSQL in Compose. Authentication is a signed JWT; dependencies resolve the current user and admin role. Events and bookings are separate routers. The booking rule is a conditional `UPDATE` that only decrements seats when enough remain. Details and diagrams: [`architecture.md`](architecture.md).

## "Why did you use a conditional UPDATE instead of locking?"

Two concurrent requests can read "1 seat left" and both try to write. A read-then-write check loses that race. The condition belongs in the write:

```sql
UPDATE events SET seats_available = seats_available - :n
WHERE id = :id AND seats_available >= :n
```

If `rowcount` is 0, the request gets a `409` and the transaction rolls back. It is the smallest correct mechanism and needs no application-level lock.

## "How do you know it works under concurrency?"

Honestly: the SQLite test suite proves the rule, not real database concurrency. The next step is a PostgreSQL integration test with two parallel bookings for the last seat. I would assert exactly one `201`, one `409`, and a final seat count of zero. That is in the future-work list because SQLite is not representative.

## "Tell me about a bug you found."

An event created at 7:00 pm rendered at 1:30 pm. SQLite dropped the timezone, the API returned a naive timestamp, and JavaScript parsed it as local time. I wrote a failing test requiring a UTC offset, fixed serialization in the schema boundary, and verified the UI again. Full story: [`ai-collaboration.md`](ai-collaboration.md#2-ai-introduced-a-timezone-bug-and-a-test-caught-it).

## "How is the code organized?"

- `routers/` — HTTP and feature boundaries
- `models.py` — persistence and relationships
- `schemas.py` — request/response contracts and UTC serialization
- `security.py` — hashing and JWTs
- `dependencies.py` — current user / admin guards
- `timeutils.py` — one UTC normalizer
- `components/` — one responsibility per UI piece
- `lib/format.ts` — currency, dates and cancellation rules

This keeps auth policy out of handlers and lets each feature evolve without touching the others.

## "What did you test, and what did you not?"

Tested: every business rule in the brief, auth and authorization, search filters, ticket validation, overbooking, past events, price snapshots, ownership, double cancellation, cancellation after start, UTC serialization, seating holds, tier pricing and payments. 58 tests, 92% line coverage, plus 36 frontend helper tests.

Not tested automatically: real PostgreSQL concurrency, cross-browser visual regressions, load/performance. Those were verified manually or documented as future work. I would rather state the gap than pretend coverage is completeness.

## "How did you use AI, and what did you not let it do?"

I used ChatGPT for the starter and the assessment pass. AI accelerated boilerplate, test expansion, UI and docs. I rejected code that did not meet the brief, caught a timezone bug and an admin filter leak, and rebuilt the history so every red test commit is executable. The full account, including what I rejected, is in [`ai-collaboration.md`](ai-collaboration.md). AI co-authorship is recorded in the commits and the public ChatGPT conversation is linked in `prompts/chatgpt-session.md`.

## "What would you improve next?"

PostgreSQL concurrency tests, idempotency keys for double-submits, Alembic migrations, refresh tokens, pagination for large catalogues, rate limiting on auth, and a public deployment with HTTPS and managed PostgreSQL. The trade-offs are documented in [`architecture.md`](architecture.md#future-work).

## "Why should we hire you over another candidate?"

Not because the app has more screens. Because the work is **inspectable**: a red-green history that can be checked out, a bug found through the UI and fixed test-first, a requirement matrix tied to tests, and an honest account of what is still missing. I can explain every decision and tell you where it would break.

