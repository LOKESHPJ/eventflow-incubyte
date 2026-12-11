# Test Report

**Date:** 11 December 2026
**Environment:** Windows, Python 3.12.10, pytest 8.3.4, Node 24, Vitest 5.1.2

## Backend

```bash
cd backend
pytest -v --cov=app --cov-report=term-missing
```

**Result:** 54 passed, 1 warning (third-party Starlette deprecation), 49.94s.
Raw output: [test-output.txt](test-output.txt).

### Coverage

| Module | Statements | Missed | Coverage |
| --- | ---: | ---: | ---: |
| app/config.py | 9 | 0 | 100% |
| app/database.py | 13 | 0 | 100% |
| app/dependencies.py | 21 | 3 | 86% |
| app/main.py | 52 | 11 | 79% |
| app/models.py | 162 | 0 | 100% |
| app/observability.py | 8 | 0 | 100% |
| app/routers/auth.py | 31 | 0 | 100% |
| app/routers/bookings.py | 45 | 0 | 100% |
| app/routers/events.py | 64 | 1 | 98% |
| app/routers/operations.py | 25 | 1 | 96% |
| app/routers/seating.py | 39 | 2 | 95% |
| app/schemas.py | 165 | 0 | 100% |
| app/security.py | 17 | 0 | 100% |
| app/services/seating.py | 315 | 63 | 80% |
| app/services/venues.py | 143 | 5 | 97% |
| app/timeutils.py | 5 | 0 | 100% |
| app/version.py | 1 | 0 | 100% |
| app/routers/admin.py | 25 | 0 | 100% |
| **Total** | **1144** | **86** | **92%** |

### What is covered

| Area | Tests |
| --- | --- |
| Operations | health, service index, database readiness probe, request id, security headers |
| Health and auth | register/login, wrong password, short password, duplicate email, current profile, profile requires auth, events/search/bookings require auth |
| Event management | admin create, non-admin rejected, duplicate event code on create and update, update, delete rules, add seats authorization and validation, past events excluded |
| Search | text, venue, category, min/max price, start/end date |
| Booking | seat reduction, price snapshot, overbooking leaves seats unchanged, zero/negative/fractional tickets rejected, past event rejected, UTC timestamp serialization, per-user booking list |
| Cancellation | seat restoration, double cancel rejected, another user forbidden, cancellation after start rejected |
| Reserved seating | show list and seat map auth, section/tier/price payload, hold creation, duplicate and invalid seats, expired hold release, confirmation creates items and tickets, failed checkout release, cancellation releases seats and tickets, recommendations, general-admission compatibility, owner-only booking details and tickets |
| Smart Match | Together, Best view, Aisle, Budget and Accessible preferences; explained reasons; invalid preference rejected |
| Admin publishing | admin-only show creation, full 144-seat conference layout, duplicate show rejected, unknown layout rejected, legacy booking blocked for reserved events |
| Venue layouts | theatre 228 rectangular orchestra/mezzanine/balcony seats, conference 144 straight-row seats, workshop 70 table seats, stadium 196 circular-bowl seats, comedy 66 half-circle seats, standing room with no seat map and general-admission booking |
| Position pricing | theatre front rows high → middle medium → back low; stadium lower bowl high → middle medium → upper low; per-seat tier and price returned in the seat map, hold and summary |
| Payments | card formatting, Luhn validation, expiry validation, success/decline test cards, general-admission payment record and booking payment reference |
| Admin control room | admin-only overview, revenue, confirmed bookings, seats sold, active holds, recent bookings and payments |
| Concurrency | atomic hold update, one-time hold claim, seat transition to booked, row-count conflicts, idempotent confirmation |

## Frontend

```bash
cd frontend
npm test
npm run build
```

**Result:** 36 tests passed. `tsc -b && vite build` succeeds and emits the production bundle.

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
| Seat helpers | immutable add/remove, maximum selection, selected total, hold countdown format |
| Showtimes | local date key, 12-hour labels, date/price/time filters, sorting, venue grouping |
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
- [x] Confirm date tabs narrow the calendar and â€œShow all datesâ€ restores it.
- [x] Confirm event details open, saving toggles, and the Saved filter shows the saved event.
- [x] Confirm checkout shows trust signals and a confirmation receipt with reference.
- [x] Confirm the calendar export button produces an `.ics` file.
- [x] Confirm an expired token returns to the sign-in screen instead of a broken shell.
- [x] Open a reserved event, choose a date and showtime, and confirm the party-size card appears before the map.
- [x] Choose 2 seats and Best view; confirm Smart Match selects a consecutive group and explains the choice.
- [x] Confirm the seat story reports section, row, view score and togetherness.
- [x] Hold the seats, watch the server countdown, pay with the simulated provider, and receive one ticket code per seat.
- [x] Open the booking in My bookings; confirm the per-seat tickets and owner-only detail modal.
- [x] Confirm no browser console errors during these flows.
- [x] Open Dj vibes and Aurora Nights; confirm standing-room events skip the seat map and go from party size to general-admission checkout.
- [x] Open Cloud Native Summit (straight conference), The Last Act (rectangular theatre blocks) and Ceramics Lab (workshop); confirm the same numbered seat style and the correct arrangement.
- [x] Open Mumbai Derby; confirm the circular stadium bowl, central field and tier legend.
- [x] Open Laugh Riot; confirm the half-circle comedy layout, curved stage and tier legend.
- [x] Confirm circular maps no longer overlap the field/stage or stack tier labels on top of seats.





- [x] Toggle dark and light theme; confirm the choice persists after reload.
- [x] Pick a Flow Intelligence mood; confirm the lineup and live signal adapt.
- [x] Pay with the success test card; confirm the receipt shows the card ending and a payment record appears for admins.
- [x] Confirm the decline test card shows a clear error without creating a booking.
- [x] Log in as admin; confirm the control room shows revenue, bookings, seats sold, active holds, recent bookings and payments.
- [x] Open an event; confirm the URL becomes /events/:id and Back closes the detail modal.
- [x] Open the booking flow; confirm the URL becomes /events/:id/book, and Back returns to the event detail.
- [x] Confirm Back from the event detail returns to Discover instead of leaving the web app.
- [x] Confirm deep links such as /events/4, /bookings, and /manage load through the SPA fallback.
