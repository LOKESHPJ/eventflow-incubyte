# Test Report

**Date:** 10 December 2026
**Environment:** Windows, Python 3.12.10, pytest 8.3.4, Node 24, Vitest 5.1.2

## Backend

```bash
cd backend
pytest -v --cov=app --cov-report=term-missing
```

**Result:** 32 passed, 1 warning (third-party Starlette deprecation), 11.48s.
Raw output: [test-output.txt](test-output.txt).

### Coverage

| Module | Statements | Missed | Coverage |
| --- | ---: | ---: | ---: |
| app/config.py | 7 | 0 | 100% |
| app/database.py | 13 | 0 | 100% |
| app/dependencies.py | 21 | 3 | 86% |
| app/main.py | 32 | 0 | 100% |
| app/models.py | 43 | 0 | 100% |
| app/observability.py | 8 | 0 | 100% |
| app/routers/auth.py | 31 | 0 | 100% |
| app/routers/bookings.py | 38 | 0 | 100% |
| app/routers/events.py | 64 | 1 | 98% |
| app/routers/operations.py | 18 | 0 | 100% |
| app/schemas.py | 51 | 0 | 100% |
| app/security.py | 17 | 0 | 100% |
| app/timeutils.py | 5 | 1 | 80% |
| app/version.py | 1 | 0 | 100% |
| **Total** | **349** | **5** | **99%** |

### What is covered

| Area | Tests |
| --- | --- |
| Operations | health, service index, database readiness probe, request id, security headers |
| Health and auth | register/login, wrong password, short password, duplicate email, current profile, profile requires auth, events/search/bookings require auth |
| Event management | admin create, non-admin rejected, duplicate event code on create and update, update, delete rules, add seats authorization and validation, past events excluded |
| Search | text, venue, category, min/max price, start/end date |
| Booking | seat reduction, price snapshot, overbooking leaves seats unchanged, zero/negative/fractional tickets rejected, past event rejected, UTC timestamp serialization, per-user booking list |
| Cancellation | seat restoration, double cancel rejected, another user forbidden, cancellation after start rejected |
| Admin provisioning | role promotion exercised in tests and documented in the README |

## Frontend

```bash
cd frontend
npm test
npm run build
```

**Result:** 21 tests passed. `tsc -b && vite build` succeeds and emits the production bundle.

| Area | Tests |
| --- | --- |
| Currency | INR formatting |
| Event state | started/past detection |
| Cancellation | confirmed + future allowed; cancelled, started and missing start time rejected |
| Sorting | soonest, price ascending and descending, immutability |
| Countdowns | whole-day math and human labels (today, tomorrow, days, weeks) |
| Availability | sold out, selling fast and remaining-seat labels |
| Featured + saved | earliest-event selection, empty lineup, toggle add/remove, immutability |
| Date tabs | today, tomorrow, weekend window and current month |
| Calendar export | iCalendar envelope, UTC timestamps, escaping |
| Accessibility | verified manually: labelled controls, dialog roles, Escape close, skip link, focus rings |

## Manual end-to-end verification

Performed against the running application at <http://127.0.0.1:5173> with the real API on port 8000.

- [x] Register a normal user and log in.
- [x] Verify the normal user has no Manage tab.
- [x] Log in as an admin; verify the Manage tab appears.
- [x] Filter by venue and confirm the event count changes; reset restores all events.
- [x] Book two tickets through the dialog; booking appears in My bookings with the event name.
- [x] Cancel a confirmed booking; status changes to cancelled and seats are returned.
- [x] Verify the Cancel button disappears for cancelled bookings and started events.
- [x] Create an event in the admin UI, edit its price, add seats and delete it.
- [x] Confirm event times display correctly in the local timezone (UTC stored, local rendered).
- [x] Confirm category chips, sorting and countdown labels update the lineup.
- [x] Confirm date tabs narrow the calendar and “Show all dates” restores it.
- [x] Confirm event details open, saving toggles, and the Saved filter shows the saved event.
- [x] Confirm checkout shows trust signals and a confirmation receipt with reference.
- [x] Confirm the calendar export button produces an `.ics` file.
- [x] Confirm an expired token returns to the sign-in screen instead of a broken shell.
- [x] Confirm no browser console errors during these flows.
