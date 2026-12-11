# EventFlow — Local Deployment

Deployed on this machine (Windows) on 11 December 2026.

## URLs
- Web app: http://127.0.0.1:5173
- API docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health
- Readiness check: http://127.0.0.1:8000/ready

Both services bind to `127.0.0.1` only, so they are not reachable from other machines.

## Accounts
- Admin: `admin@eventflow.dev` / `EventFlow2026!`
- Normal user: `user@eventflow.dev` / `UserFlow2026!`

The admin account can manage events; the normal account can only browse and book.

## Seeded data
- **Neon Nights Live** — 31 Dec 2026, 7:30 pm, Skyline Arena, Music
- **Cloud Native Summit** — 18 Feb 2027, 9:00 am, Convention Centre, Conference

## Project location
`C:\Users\acer\eventflow-incubyte`

## Start / restart
```powershell
cd C:\Users\acer\eventflow-incubyte
.\run-backend.ps1      # terminal 1 -> API on :8000
.\run-frontend.ps1     # terminal 2 -> built SPA on :5173
```

The frontend script serves the production build in `frontend/dist`. After changing frontend code,
run `npm run build` in `frontend/` before restarting it. Stop a service with `Ctrl+C`.

## Configuration
`backend/.env` (gitignored) holds the SQLite URL, a generated `JWT_SECRET`, the token lifetime and
allowed CORS origins (`http://localhost:5173`, `http://127.0.0.1:5173`). The app loads it
automatically through `python-dotenv`.

Database: `backend/eventflow.db` (SQLite). Delete it to start fresh; tables are created on boot.

## What was implemented for the assessment
- Expanded the backend suite from 9 to 32 tests (99% coverage) covering every business rule.
- Added `GET /api/auth/me` so the SPA can restore the signed-in role after a reload.
- Added event details to booking responses and fixed UTC timestamp serialization (SQLite drops the
  timezone marker, which previously shifted displayed times).
- Added liveness/readiness probes, request IDs, timing logs and security headers.
- Rebuilt the SPA into components with:
  - registration and login,
  - venue/category/price/date filters,
  - an accessible ticket-quantity booking dialog,
  - a bookings page with event names and cancellation only while valid,
  - an admin workspace for create, edit, delete and add seats.
- Added keyboard/Escape handling, focus rings and a skip link.
- Added frontend unit tests, GitHub Actions CI, screenshots, a test report, requirement
  traceability (`docs/assessment-compliance.md`), architecture diagrams and the exported AI session.

## Verification performed
- Backend: 32 passed, 99% coverage.
- Frontend: 14 unit tests passed and the production build succeeds.
- Browser end-to-end: normal-user role gating, filters, booking, cancellation, admin create/edit/
  add-seats/delete, timezone display and zero console errors.
- The TDD history is complete: every feature has a red test commit followed by a green implementation commit, with refactor commits for email normalization, event lookup and UTC handling.

## Going to the public internet
This is a local deployment. The repository includes Docker Compose for PostgreSQL, but Docker and
cloud CLIs are not installed here and no cloud credentials are available. A public deployment would
also need:
- a strong `JWT_SECRET` and the real frontend origin in `CORS_ORIGINS`,
- PostgreSQL instead of SQLite,
- HTTPS and a production static host instead of the Vite preview server,
- removal of the seeded demo accounts and data.
