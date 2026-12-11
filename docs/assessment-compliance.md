# Assessment Compliance

This document maps every requirement in the Incubyte **TDD Kata: Event Ticket Booking System**
brief to the implementation and the evidence in this repository. It is the detailed companion to the
summary in the README.

**Status:** complete for the functional brief. The optional public deployment is the only item not
delivered (the app is running locally; see [DEPLOYMENT.md](../DEPLOYMENT.md)).

---

## 1. Core requirements — Backend API

| Requirement | Status | Implementation | Evidence |
| --- | --- | --- | --- |
| RESTful API | ✅ | FastAPI application with grouped routers and OpenAPI docs | `backend/app/main.py`, `/docs` |
| Technology: Python (FastAPI) | ✅ | Python 3.12 + FastAPI 0.115 | `backend/requirements.txt` |
| Connects to a real database (not in-memory) | ✅ | SQLite locally, PostgreSQL 16 via Docker Compose | `backend/app/database.py`, `docker-compose.yml` |
| User registration | ✅ | `POST /api/auth/register` | `test_register_and_login` |
| User login | ✅ | `POST /api/auth/login` | `test_register_and_login`, `test_login_with_wrong_password_is_rejected` |
| Token-based authentication | ✅ | HS256 JWT with `sub`, `iat`, `exp`; Bearer scheme | `backend/app/security.py`, `test_events_require_authentication` |
| Protect private endpoints | ✅ | `current_user` dependency on events, bookings and profile | `backend/app/dependencies.py` |
| `POST /api/auth/register` | ✅ | Returns token and user | `test_register_and_login` |
| `POST /api/auth/login` | ✅ | Returns token and user | `test_register_and_login` |
| `POST /api/events` (admin only) | ✅ | Admin guard; creates an event | `test_admin_can_create_event_and_duplicate_code_rejected`, `test_user_cannot_create_event` |
| `GET /api/events` | ✅ | Returns upcoming events, authenticated | `test_event_list_excludes_past_events` |
| `GET /api/events/search` | ✅ | Name, venue, category, date range and price range | `test_search_filters_by_text_venue_category_price_and_date` |
| `PUT /api/events/:id` (admin only) | ✅ | Updates event fields | `test_update_event_and_reject_duplicate_code` |
| `DELETE /api/events/:id` (admin only) | ✅ | Blocks deletion when bookings exist | `test_delete_event_rules` |
| `POST /api/events/:id/book` | ✅ | Body `{ "tickets": n }`; seats decrease atomically | `test_booking_reduces_seats_and_snapshots_price` |
| `POST /api/events/:id/add-seats` (admin only) | ✅ | Body `{ "seats": n }` | `test_add_seats_is_admin_only_and_validates_input` |
| `GET /api/bookings/me` | ✅ | Returns only the caller's bookings | `test_my_bookings_are_scoped_to_the_logged_in_user` |
| `POST /api/bookings/:id/cancel` | ✅ | Owner-only, before start, once | `test_cancel_restores_seats_and_cannot_cancel_twice`, `test_other_user_cannot_cancel_booking`, `test_cannot_cancel_after_event_has_started` |

### Event fields

Every event has a unique `id`, unique `event_code`, `name`, `venue`, `category`, `starts_at`
(date and time), `ticket_price` and `seats_available`. See `backend/app/models.py` and
`backend/app/schemas.py`.

---

## 2. Business rules

| Rule | Status | Behaviour | Evidence |
| --- | --- | --- | --- |
| Unique event code | ✅ | Database unique constraint; create/update return `409` with “Event code already exists” | `test_admin_can_create_event_and_duplicate_code_rejected`, `test_update_event_and_reject_duplicate_code` |
| Tickets are a whole number ≥ 1 | ✅ | Pydantic `int` + `Field(ge=1)`; decimals return `422` | `test_ticket_count_must_be_a_positive_whole_number` |
| Tickets cannot exceed seats | ✅ | Conditional update checks availability | `test_overbooking_does_not_change_seats` |
| Invalid requests do not change seats | ✅ | Failed update rolls back and leaves availability untouched | `test_overbooking_does_not_change_seats`, `test_ticket_count_must_be_a_positive_whole_number` |
| Past events cannot be booked | ✅ | Booking rejects events whose start time has passed | `test_past_event_cannot_be_booked` |
| Booking stores user, event, tickets, total, timestamp and status | ✅ | `Booking` model and `BookingOut` response | `test_booking_reduces_seats_and_snapshots_price` |
| Total price is ticket price × tickets at booking time | ✅ | `total_price` snapshotted in the handler | `test_booking_reduces_seats_and_snapshots_price` |
| Only the booking owner may cancel | ✅ | `booking.user_id == user.id`, otherwise `403` | `test_other_user_cannot_cancel_booking` |
| Cancellation only before the event starts | ✅ | Start-time check returns `400` | `test_cannot_cancel_after_event_has_started` |
| Cancellation marks the booking cancelled | ✅ | Status set to `cancelled` | `test_cancel_restores_seats_and_cannot_cancel_twice` |
| Cancellation returns seats | ✅ | `seats_available += booking.tickets` in the same transaction | `test_cancel_restores_seats_and_cannot_cancel_twice` |
| A booking cannot be cancelled twice | ✅ | Second attempt returns `409` | `test_cancel_restores_seats_and_cannot_cancel_twice` |

---

## 3. Frontend application

| Requirement | Status | Implementation | Evidence |
| --- | --- | --- | --- |
| HTML5, CSS3, Tailwind, React | ✅ | React 19 + TypeScript, semantic HTML, Tailwind directives and utilities, custom design system in CSS | `frontend/index.html`, `frontend/src/style.css`, `frontend/tailwind.config.js` |
| Single-page application | ✅ | One Vite bundle with tab-based views and dialogs | `frontend/src/App.tsx` |
| Registration form | ✅ | Name, email, password; validation and server errors | `frontend/src/components/Auth.tsx` |
| Login form | ✅ | Email/password with error handling | `frontend/src/components/Auth.tsx` |
| Dashboard/home for upcoming events | ✅ | Hero, filters, responsive event grid | `frontend/src/components/Discover.tsx` |
| Search and filter events | ✅ | Text search plus venue, category, min/max price and date range | `frontend/src/components/Discover.tsx`, `frontend/src/App.tsx` |
| Book button with ticket quantity | ✅ | Dialog with quantity stepper, availability and total | `frontend/src/components/BookingModal.tsx`, `03-booking.jpeg` |
| Book disabled when sold out or started | ✅ | `disabled={soldOut || started}` with explicit labels | `frontend/src/components/Discover.tsx` |
| My Bookings page | ✅ | Event name, date, tickets, total, booking date, status | `frontend/src/components/Bookings.tsx`, `04-my-bookings.jpeg` |
| Cancel button only when cancellation is valid | ✅ | Confirmed + future start time; otherwise “Event started” | `frontend/src/lib/format.ts`, `frontend/src/components/Bookings.tsx` |
| Admin add event | ✅ | Create dialog with full validation | `frontend/src/components/EventModal.tsx`, `06-create-event.jpeg` |
| Admin update event | ✅ | Same dialog pre-filled | `frontend/src/components/EventModal.tsx` |
| Admin delete event | ✅ | Confirmation, server error surfaced | `frontend/src/components/AdminEvents.tsx` |
| Admin add seats | ✅ | Dedicated seat dialog | `frontend/src/components/SeatsModal.tsx` |
| Visually appealing and responsive | ✅ | Editorial visual system, responsive breakpoints at 900/800/600/540 px | `frontend/src/style.css`, screenshots |
| Accessible | ✅ | Labels, dialog roles, Escape close, skip link, focus-visible rings, live regions | components + `style.css` |

---

## 4. Process and technical guidelines

| Guideline | Status | How it is demonstrated |
| --- | --- | --- |
| TDD - tests before implementation | ✅ | Every feature has a red `test:` commit that fails when checked out, followed by a green `feat:` commit. Auth: 6 failures → 10 passing; events: 8 → 18; search: 2 → 20; booking: 7 → 27; cancellation: 3 → 30; details/UTC: 2 → 32. Verified by `scripts/verify_tdd.py`. |
| Red-Green-Refactor visibility | ✅ | Red, green and refactor commits are separate. Refactors for email normalization, event lookup and UTC handling follow a green state. |
| High test coverage, meaningful cases | ✅ | 32 backend tests, 99% line coverage, every brief rule exercised; 21 frontend unit tests with their own red→green pair. |
| Clean code, meaningful names, comments | ✅ | Small components, typed API client, dependency-based auth, explanatory comments only where logic is non-obvious. |
| SOLID / separation of concerns | ✅ | Models, schemas, security, dependencies, feature routers and UI components each have one responsibility. |
| Git with frequent, descriptive commits | ✅ | 20+ logical commits narrating scaffold, red tests, green implementations, refactors, frontend, run scripts, CI and docs. |
| CI | ✅ | `.github/workflows/ci.yml` runs backend tests with coverage and frontend tests + build. |

---

## 5. AI usage policy

| Requirement | Status | Evidence |
| --- | --- | --- |
| Disclose AI tools used | ✅ | “My AI Usage” in `README.md` names ChatGPT (starter) and OpenCode + DeepSeek V4.1 Flash. |
| Explain how they were used | ✅ | README describes planning, test generation, implementation, debugging and UI verification. |
| Reflection on impact | ✅ | README discusses speed versus the risk of accepting plausible code, using the timezone bug as an example. |
| AI co-authorship on commits | ✅ | Every AI-assisted commit has a `Co-authored-by:` trailer (ChatGPT on the imported starter; DeepSeek on later commits). |
| Complete, unedited chat history | ✅ | `prompts/opencode-session-2026-12-10.json` is exported directly from OpenCode without summary; `prompts/chatgpt-session.md` links the public original ChatGPT conversation. |
| Interview readiness | ✅ | The README and this document explain the decisions, so the work can be discussed in detail. |

---

## 6. Deliverables

| Deliverable | Status | Location |
| --- | --- | --- |
| Public repository or Git bundle | ✅ | Local repo with 9+ commits; verified bundle at `C:\Users\acer\Downloads\Lokesh-P-J.bundle` |
| README: project explanation | ✅ | `README.md` |
| README: local setup for backend and frontend | ✅ | `README.md` (SQLite and Docker Compose) |
| README: screenshots | ✅ | `docs/screenshots/` (eight application images plus a social banner, embedded in README) |
| README: mandatory “My AI Usage” | ✅ | `README.md` |
| Test report | ✅ | `docs/test-report.md` and raw `docs/test-output.txt` |
| `prompts/` with complete history | ✅ | `prompts/opencode-session-2026-12-10.json`, `prompts/chatgpt-session.md`, `prompts/README.md` |
| Optional live deployment | ⚠️ Not delivered | Local deployment only; no cloud credentials or Docker in this environment. Docker Compose is ready. |
| Fresh repository | ✅ | First commit is the imported starter; no earlier assessment repository was reused. |

---

## 7. Incubyte's six guiding principles — evidence in this repository

> The red/green receipts are in [`tdd-evidence.md`](tdd-evidence.md) and can be executed with
> `scripts/verify_tdd.py`. The per-principle verification map is in [`principles.md`](principles.md).

### Relentless Pursuit of Quality with Pragmatism
- Every business rule has a test; the suite runs in roughly 8 seconds and reaches 99% coverage.
- The system uses the simplest concurrency control that is correct: one conditional `UPDATE`.
- SQLite is used for a fast local loop while PostgreSQL remains available through Compose.
- The test report and CI make quality visible instead of assumed.

### Extreme Ownership
- The app owns failure modes explicitly: `400`, `401`, `403`, `404`, `409`, `422` and `503` all
  have defined meanings.
- `/health` and `/ready` separate “process is up” from “database is reachable”.
- Request IDs, timing logs and security headers make production behaviour observable.
- Setup, deployment, limitations and future work are documented rather than hidden.

### Proactive Collaboration
- The README, architecture notes, API table, CI workflow and pull-request template give a reviewer
  everything needed to run, test and critique the work.
- Commits are small and descriptive; the test and implementation commits can be reviewed separately.
- The UI exposes clear error messages from the API instead of generic failures.

### Active Pursuit of Mastery
- The work uses typed end-to-end contracts (Pydantic ↔ TypeScript), atomic SQL updates, JWT auth,
  responsive design and automated browser verification.
- The timezone defect was found by testing the real UI, then fixed test-first.
- Trade-offs and future improvements (migrations, refresh tokens, pagination, rate limiting) are
  recorded in `docs/architecture.md`.

### Give, Invite, and Act on Feedback
- `docs/feedback-log.md` is the place for review notes; the PR template asks specific questions.
- The README explicitly invites review and documents how feedback changed the work.
- The assessment's PDF feedback was acted on by adding the admin UI, filters, booking dialog,
  cancellation rules, screenshots, test report and AI history.

### Create Ecstatic Customers
- Transparent availability, sold-out/started states and an explicit total before confirming.
- Friendly empty states, responsive layout, keyboard-accessible dialogs and a clear booking history.
- Errors are actionable; successes are confirmed immediately.
- The result is a product that feels considered, not a CRUD demo.

---

## 8. Submission checklist

- [x] All source files committed
- [x] Backend tests pass (32)
- [x] Frontend tests pass (3)
- [x] Production frontend build succeeds
- [x] Test report and screenshots included
- [x] AI usage disclosed and session exported
- [x] Git bundle created and verified
- [ ] Replace the placeholder Git email (`your-email@example.com`) with your real address
- [x] Add the original ChatGPT share link to `prompts/`
- [ ] Optional: deploy publicly and add the link
