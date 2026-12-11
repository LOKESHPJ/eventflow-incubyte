# Engineering Journal

A short, factual log of the assessment. Dates are local.

## 10 December 2026 — deploy, audit, close the gaps

- Extracted and deployed the starter locally: FastAPI on `127.0.0.1:8000`, Vite preview on `127.0.0.1:5173`.
- Installed Python 3.12, created the venv and confirmed the starter's 9 backend tests passed.
- Read the assessment PDF and the Software Craftsperson JD, then audited the app against both.
- Found the real gaps: no admin UI, search but no filters, ticket quantity via `window.prompt`, cancel shown even after an event started, missing screenshots/test report/AI history, no meaningful Git history.
- Expanded the backend suite to cover auth, admin management, search, booking, cancellation, delete rules and UTC timestamps.
- Added `GET /api/auth/me`, booking event details and a booking dialog with quantity and total.
- Built the admin workspace (create, edit, delete, add seats) and the filter bar.
- Fixed the missing frontend types and `vite-env.d.ts` so `npm run build` actually type-checks.

## 11 December 2026 — bugs, design, hardening

- **Timezone bug:** an event entered as 7:00 pm displayed as 1:30 pm. Wrote a failing UTC test, fixed serialization, corrected the demo data, verified again.
- **Admin filter leak:** after filtering Discover, Manage showed only the filtered subset. Fixed tab loading and verified the filter was restored on return.
- Replaced the plain UI with an editorial design system: Fraunces/Manrope, forest-lime-coral palette, poster cards, ticket stubs, ticker, admin metrics.
- Added accessibility: labelled navigation, live regions, skip link, focus-visible rings, Escape-to-close dialogs, reduced-motion support.
- Added operational endpoints: `/health`, `/ready`, request IDs, security headers and timing logs.
- Split the API into feature routers and shared UTC handling.
- Rebuilt the Git history as executable TDD slices: red `test:` commit → green `feat:` commit → `refactor:` where it earned its place.
- Verified red and green states in isolated worktrees, refreshed coverage (58 tests, 92%), screenshots, the test report and the public ChatGPT link.

## What I would do next

- PostgreSQL-backed concurrency tests (parallel bookings against the last seat).
- Idempotency keys for double-submits and retries.
- A public deployment with managed PostgreSQL, HTTPS and a hardened static host.
- Alembic migrations and a background job for booking reminders.
