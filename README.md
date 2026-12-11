# EventFlow — Event Ticket Booking System

![CI](https://github.com/LOKESHPJ/eventflow-incubyte/actions/workflows/ci.yml/badge.svg)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-94%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/coverage-92%25-brightgreen)
![TDD](https://img.shields.io/badge/TDD-red%20%E2%86%92%20green-176b52)

![EventFlow — event ticket booking with an executable TDD history](docs/screenshots/social-preview.png)

**A production-minded event ticketing product built for the Incubyte TDD kata — and built to be
inspected, not just demoed.**

Discover live events, filter the lineup, save what you like, book in a dialog and manage the
calendar from one place. Built with FastAPI, React, PostgreSQL/SQLite.

### Why this stands out

- **The booking rule is correct under concurrency.** General admission uses one conditional
  `UPDATE ... WHERE seats_available >= :tickets`; reserved seating uses an atomic seat hold,
  a one-time hold claim and `409` conflict responses, so two people cannot take the same seat.
- **The TDD history is executable.** Every `test:` commit fails when checked out; the next `feat:`
  commit turns it green. 12/12 backend states are verified in isolated worktrees, and the same
  pattern covers the frontend helpers.
- **The product surface is complete.** A featured pass, quick category filters, date tabs, sorting,
  countdowns, saved events, a full detail view, reserved seating and a ticket-stub booking history.
- **Reserved seating is party-first, not clone-first.** Pick a showtime, choose the party size,
  then let Smart Match rank seats by Together, Best view, Aisle, Budget or Accessible — every pick
  comes with a plain-language reason and a seat story.
- **The layout follows the room.** Party and music events are standing room with no seat map;
  conference and workshop events use straight rows; theatre uses a rectangular orchestra,
  mezzanine and balcony arrangement; sports uses a circular stadium bowl; comedy uses a half-circle.
- **The surface has its own signal.** Midnight glass, a live-signal hero, Flow Intelligence and
  lime/cyan accents make EventFlow feel like a product, not a template. The same booking flow adapts to each.
- **Discovery follows patterns from real products.** Image-led cards, date tabs, saving and a
  confirmation receipt are borrowed from Eventbrite, BookMyShow, Luma and DICE; the trade-offs and
  the reserved-seating comparison are in [the market scan](docs/market-analysis.md).
- **A real bug was found through the UI and fixed with a regression test.** Admin-created events
  shifted time zones (7:00 pm → 1:30 pm) because SQLite dropped the UTC marker; the fix is protected
  by a test and explained in [`ai-collaboration.md`](docs/ai-collaboration.md).
- **The admin workspace is real.** Create, edit and delete events, add seats, publish a reserved
  show with a full venue map, and see capacity, category mix and average price at a glance.
- **Accessible and responsive.** Keyboard-dismissable dialogs, labelled controls, a skip link,
  visible focus rings and reduced-motion support.
- **Operations are part of the product.** `/health`, `/ready`, request IDs, timing logs, security
  headers, CI and a written runbook.
- **The thinking is visible.** A linked Obsidian vault holds the pre-project spec and test-plan
  baseline, the six Incubyte principles mapped to evidence, ADRs, traceability and a curated graph map.

### Project blueprint — Obsidian

![Obsidian Graph View of the EventFlow planning vault](docs/screenshots/27-obsidian-graph.png)

The repository includes a self-contained planning vault at [`docs/planning/`](docs/planning/). It is
plain Markdown with wikilinks, callouts and Mermaid, so it reads on GitHub and opens as an Obsidian
vault without plugins.

- Open [`docs/planning/`](docs/planning/) as a vault and start at [`Home`](docs/planning/Home.md).
- Graph View filter: `path:"Map"` — the clean blueprint is
  [`Map/00 Map`](docs/planning/Map/00%20Map.md).
- Baseline before coding: [pre-project spec](docs/planning/00a-pre-project-spec.md) and
  [pre-project test plan](docs/planning/03a-pre-project-test-plan.md).
- [Six principles](docs/planning/01a-six-principles.md) mapped to requirements, tests and evidence.
- [Traceability](docs/planning/06-traceability.md) and [ADRs](docs/planning/08-decisions/adr-001-react-router.md)
  turn the plan into reviewable engineering.

The graph is intentionally curated: Brief → Principles (6) → Spec → Tests → Delivery → Evidence →
Release. Clear the filter to explore the full vault.

### 60-second tour

| If you have… | Look at |
| --- | --- |
| 30 seconds | The [screenshots](#screenshots) below |
| 2 minutes | `git log --oneline` — alternating `test:` / `feat:` / `refactor:` commits |
| 5 minutes | [Market scan](docs/market-analysis.md) and [architecture](docs/architecture.md) |
| 10 minutes | [Assessment compliance](docs/assessment-compliance.md) |
| 15 minutes | Engineering evidence: [tests](docs/test-report.md), [TDD history](docs/tdd-evidence.md), [AI collaboration](docs/ai-collaboration.md) |

<details>
<summary><strong>See the red → green receipt (12 verified backend states)</strong></summary>

| Slice | Red commit | Red result | Green commit | Green result |
| --- | --- | --- | --- | --- |
| Authentication | `de96c81` | 6 failed | `98444a3` | 10 passed |
| Event management | `c74da4e` | 8 failed | `0c194e5` | 18 passed |
| Search | `7ea16c2` | 2 failed | `86c2b86` | 20 passed |
| Booking | `4c7468c` | 7 failed | `5ed5b96` | 27 passed |
| Cancellation | `0464feb` | 3 failed | `6ad377b` | 30 passed |
| Details + UTC | `d24e7cf` | 2 failed | `4c57496` | 32 passed |

Frontend helpers follow the same red → green pattern and end at 30 passing tests.

```bash
backend\.venv\Scripts\python.exe scripts\verify_tdd.py
# 12/12 backend commit states matched the documented history
```

Full table and manual commands: [`docs/tdd-evidence.md`](docs/tdd-evidence.md).

</details>

Every requirement in the brief is tracked in
[docs/assessment-compliance.md](docs/assessment-compliance.md), including the six Incubyte guiding
principles. Design decisions are documented in [docs/architecture.md](docs/architecture.md).

### Preserved seating reference

The complete party-first reserved-seating version is kept locally as the
`test/party-first-seating` branch and the `v1.7.0-seating` tag. To return to it before trying
another implementation:

```bash
git switch test/party-first-seating
```

All eight demo events are seeded with the right layout, so every event opens the showtime → party
size flow. Standing-room events skip the seat map; seated events open their theatre, workshop,
stadium or comedy map.

## Latest update — reserved seating & venue layouts

**December 2026**

This update adds the complete party-first ticketing flow and makes the seat map follow the room
instead of forcing every event into one grid.

| Update | What it does |
| --- | --- |
| **Party-first flow** | Showtime → how many seats → Smart Match → exact seats → hold → checkout → per-seat ticket |
| **Smart Match** | Together / Best view / Aisle / Budget / Accessible, each with a plain-language reason |
| **Seat story** | Section, row, view score, togetherness and a one-tap regroup action |
| **Standing room** | Dj vibes, Neon Nights Live and Aurora Nights have no seat map; they go straight to general-admission checkout |
| **Theatre blocks** | The Last Act uses rectangular orchestra, mezzanine and balcony blocks with standard numbered seats |
| **Straight rows** | Cloud Native Summit and Ceramics Lab use row-and-aisle maps |
| **Position pricing** | Stadium lower bowl high → middle medium → upper low; theatre front rows high → middle medium → back low |
| **Price display** | Event cards and event details hide ticket prices; exact seat prices appear on the seat map and summary |
| **Future signal** | Midnight glass shell, live-signal hero, Flow Intelligence vibe matcher and neon event cards |
| **Mood check-in** | Electric / Curious / Laugh / Dramatic / Competitive / Hands-on moods filter the lineup and adapt the live signal |
| **Realistic demo payment** | Card form with formatting and validation, success and decline test cards, payment reference and receipt |
| **Admin control room** | Revenue, bookings, seats sold, active holds, recent bookings and payment activity |
| **Dark / light theme** | Persistent theme switch across discovery and auth |
| **Circular stadium** | Mumbai Derby uses concentric rings around a central field |
| **Half-circle comedy** | Laugh Riot uses arc rows facing a curved stage |
| **Server holds** | 10-minute holds, atomic seat updates, idempotent confirmation and one ticket code per seat |
| **Admin publishing** | Publish reserved or standing shows with the layout and capacity chosen in Manage |

### Verification (11 December 2026)

| Check | Result |
| --- | --- |
| Backend tests | **58 passed** |
| Backend coverage | **92%** |
| Frontend tests | **36 passed** |
| Production build | **green** |
| Layout smoke test | **8/8 events pass** |

```text
PASS Dj vibes               standing    0 seats  mode=general
PASS Neon Nights Live       standing    0 seats  mode=general
PASS Laugh Riot             comedy     66 seats  mode=reserved
PASS The Last Act           theatre   228 seats  mode=reserved
PASS Ceramics Lab           workshop   70 seats  mode=reserved
PASS Cloud Native Summit    conference 144 seats  mode=reserved
PASS Aurora Nights          standing    0 seats  mode=general
PASS Mumbai Derby           stadium   196 seats  mode=reserved
ALL LAYOUTS PASS
```

Full test detail: [test report](docs/test-report.md). Product analysis:
[market scan](docs/market-analysis.md). Layout screenshots:
[standing](docs/screenshots/15-standing-tickets.jpeg),
[stadium](docs/screenshots/17-stadium.jpeg),
[comedy](docs/screenshots/18-comedy.jpeg),
[workshop](docs/screenshots/19-workshop.jpeg),
[theatre](docs/screenshots/20-theatre.jpeg).

## Screenshots

| Sign in | Discover and filter |
| --- | --- |
| ![Sign in](docs/screenshots/01-login.jpeg) | ![Discover](docs/screenshots/02-discover.jpeg) |

| Book tickets | My bookings |
| --- | --- |
| ![Booking](docs/screenshots/03-booking.jpeg) | ![My bookings](docs/screenshots/04-my-bookings.jpeg) |

| Admin workspace | Create event |
| --- | --- |
| ![Admin](docs/screenshots/05-admin.jpeg) | ![Create event](docs/screenshots/06-create-event.jpeg) |

| Event details | Booking confirmation |
| --- | --- |
| ![Event details with calendar export](docs/screenshots/07-detail.jpeg) | ![Booking confirmation receipt](docs/screenshots/08-confirmation.jpeg) |

| Showtimes and filters | Party size first |
| --- | --- |
| ![Reserved showtimes with date strip and filters](docs/screenshots/09-showtimes.jpeg) | ![How many seats party picker with Smart Match](docs/screenshots/10-party-size.jpeg) |

| Interactive seat map | Seat story and Smart Match |
| --- | --- |
| ![Interactive seat map with tiers and seat states](docs/screenshots/11-seat-map.jpeg) | ![Seat story with view score and togetherness](docs/screenshots/12-seat-story.jpeg) |

| Reserved booking confirmation | Per-seat tickets |
| --- | --- |
| ![Reserved booking confirmation](docs/screenshots/13-confirmation.jpeg) | ![Booking details with one ticket code per seat](docs/screenshots/14-tickets.jpeg) |

| Standing room · party size | Standing room · checkout |
| --- | --- |
| ![Standing room ticket picker](docs/screenshots/15-standing-tickets.jpeg) | ![Standing room checkout](docs/screenshots/16-standing-checkout.jpeg) |

| Stadium · circular bowl | Comedy · half circle |
| --- | --- |
| ![Circular stadium seat map](docs/screenshots/17-stadium.jpeg) | ![Half-circle comedy seat map](docs/screenshots/18-comedy.jpeg) |

| Workshop · straight rows | Theatre · rectangular blocks |
| --- | --- |
| ![Workshop straight-row seat map](docs/screenshots/19-workshop.jpeg) | ![Theatre rectangular block seat map](docs/screenshots/20-theatre.jpeg) |

| Future signal hero | Flow Intelligence |
| --- | --- |
| ![Midnight live-signal hero](docs/screenshots/21-future-hero.jpeg) | ![Flow Intelligence vibe matcher](docs/screenshots/22-future-intelligence.jpeg) |

| Future event cards | Future sign-in |
| --- | --- |
| ![Glass event cards with neon accents](docs/screenshots/23-future-cards.jpeg) | ![Dark futuristic sign-in](docs/screenshots/24-future-auth.jpeg) |

| Simulated payment | Admin control room |
| --- | --- |
| ![Card payment form with test cards](docs/screenshots/25-payment.jpeg) | ![Admin revenue, bookings and payments](docs/screenshots/26-admin-control-room.jpeg) |

## Stack

- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, JWT (PyJWT), argon2 password hashing
- **Database:** PostgreSQL (Docker Compose) or SQLite (local quick start)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, lucide-react, React Router
- **Tests:** pytest + FastAPI TestClient, Vitest, React Testing Library
- **DevOps:** Docker Compose, GitHub Actions

## Features

### Authentication
- Register and log in with email and password (minimum 8 characters, unique email).
- JWT bearer tokens secure every event, booking and profile endpoint.
- `GET /api/auth/me` restores the signed-in profile, including the admin role.

### Events
- Browse all upcoming events; past events are hidden from the list.
- Search and filter by name, venue, category, price range and date range.
- Quick category chips, price/date sorting, countdowns and live availability signals.
- A featured-event pass in the hero and a full event-detail view with booking, saving and calendar export.
- Date tabs (Today / Tomorrow / This weekend / This month) to narrow the calendar quickly.
- Event cards use local category photography with a dark editorial overlay, so the lineup feels like a real listing rather than placeholders.
- A photographic category craft above the lineup — tap Live music, Big ideas, Theatre, Sports, Comedy or Workshops to filter the lineup and jump to the events.
- Save events locally and filter the lineup by **Saved**.
- Admins can create, update and delete events and add seats.
- Event codes are unique; duplicates are rejected with a clear `409` error.
- Deleting an event with booking history is blocked to preserve records.

### Reserved seating
- Pick a date and venue showtime, then choose the party size **before** the seat map.
- **Standing room** events skip the seat map and go straight to general-admission checkout.
- **Conference and workshop** events use straight rows with aisle splits.
- **Theatre** events use rectangular orchestra, mezzanine and balcony blocks with the same numbered seat style.
- Prices follow position: stadium lower bowl → high, middle → medium, upper → low; theatre front rows → high, middle → medium, back → low.
- Event cards and event details do not show ticket prices; the exact price appears on the seat map and in the summary.
- **Sports** events use a circular stadium bowl around a central field.
- **Comedy** events use a half-circle facing the stage.
- Interactive map with row letters, tier prices, accessible seats and Available / Sold / Smart pick /
  Selected states.
- Smart Match ranks consecutive groups by **Together**, **Best view**, **Aisle**, **Budget** or
  **Accessible**, and explains the recommendation.
- Seat story shows the section, row, view score and whether the group is side by side.
- Server-enforced 10-minute holds with a visible countdown, release, expiry and idempotent
  confirmation.
- One unique ticket code per seat, with owner-only booking details and ticket lookup.
- Admins can publish a reserved or standing show with the chosen layout from the Manage tab.

### Personalisation
- Flow Intelligence moods: Electric, Curious, Laugh, Dramatic, Competitive and Hands-on.
- Moods filter the lineup and adapt the live signal without fake urgency.
- Dark and light themes persist across reloads and work on the sign-in screen too.

### Payments
- Realistic card form with formatting, Luhn and expiry validation.
- Test success card `4242 4242 4242 4242`; decline card `4000 0000 0000 0002`.
- Payments are simulated: no real card is charged and no card details are stored.
- Confirmed bookings store a payment reference and show the card ending on the receipt.

### Admin control room
- Revenue, confirmed bookings, seats sold and active holds.
- Recent bookings with user, event, tickets, total and status.
- Recent payments with reference, event, amount and status.
- Existing event create/edit/delete, add-seats and reserved-show publishing remain.

### Bookings
- Book a whole number of tickets (`>= 1`) without exceeding available seats.
- Seat reservation uses a conditional `UPDATE`, so concurrent requests cannot oversell.
- Past events cannot be booked.
- Every booking snapshots the user, event, ticket count, total price, booking time and status.
- Users only see their own bookings.
- Only the booking owner can cancel, only before the event starts, and only once.
- Cancelling returns the tickets to the event's available seats.
- The UI disables booking for sold-out or started events and only offers Cancel when it is valid.

### Admin provisioning
The first registered account is a normal user. Promote an account with SQL:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

For SQLite from `backend/`:

```bash
python -c "import sqlite3; c=sqlite3.connect('eventflow.db'); c.execute(\"UPDATE users SET role='admin' WHERE email='admin@example.com'\"); c.commit()"
```

### Demo layout seed

Rebuild the eight-event demo catalogue with every venue layout:

```bash
cd backend
.venv\Scripts\python.exe seed_seating.py
```

It rebuilds every demo table, recreates the demo accounts, and creates standing
room, straight-row conference/workshop, curved theatre, circular stadium and half-circle comedy examples.

## Routing

EventFlow uses real URL routes with React Router, so the browser Back button behaves like a normal
website instead of leaving the app:

| Route | Screen |
| --- | --- |
| `/` | Discover |
| `/events/:id` | Event detail |
| `/events/:id/book` | Showtime / party / seats / checkout |
| `/bookings` | My Bookings |
| `/bookings/:id` | Booking details and tickets |
| `/manage` | Admin workspace |

Back from a booking flow returns to the event; Back from an event returns to Discover. The
production container serves the SPA fallback, so deep links such as `/events/4` and `/bookings`
work on refresh.

## Run 24/7

The repo includes a single production container and a Render blueprint. FastAPI serves the React
build and the API from the same origin, so there is no separate static host or CORS setup.

**Live demo:** <https://eventflow-incubyte.onrender.com> — free Render instance; the first request
after inactivity can take up to a minute.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/LOKESHPJ/eventflow-incubyte)

See [DEPLOYMENT.md](DEPLOYMENT.md) for the one-click steps and environment variables. The first
boot seeds the demo catalogue automatically when the database is empty (`SEED_DEMO=1`).

> Render's free web plan sleeps after inactivity. Use the Starter web plan and Basic Postgres for a
> true 24/7 service.

## Run locally (SQLite)

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload
```

The API runs at <http://127.0.0.1:8000>. Interactive docs: <http://127.0.0.1:8000/docs>.
Health check: <http://127.0.0.1:8000/health>.

`.env` is loaded automatically. Set `JWT_SECRET` to a long random value and keep `.env` out of Git.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL (default <http://localhost:5173>). The UI expects the API at
`http://127.0.0.1:8000`; override it with `VITE_API_URL` when needed.

### Run the tests

```bash
# Backend — 58 tests, 92% coverage
cd backend
pytest -q --cov=app --cov-report=term-missing

# Frontend — formatting, sorting, countdowns and cancellation rules
cd frontend
npm test
npm run build

# Prove the red/green history (12 commit states)
cd ..
backend\.venv\Scripts\python.exe scripts\verify_tdd.py
```

Full results: [docs/test-report.md](docs/test-report.md).

## Run with Docker Compose (PostgreSQL)

```bash
docker compose up --build
```

- API: <http://localhost:8000/docs>
- Frontend: <http://localhost:5173>

Before deploying anywhere public, replace `JWT_SECRET`, the database password and the CORS origin
in `docker-compose.yml`.

## Operations

- `GET /health` is the liveness probe; `GET /ready` also executes `SELECT 1` and returns `503` when
  the database is unavailable.
- Every response carries an `X-Request-ID` (client-supplied or generated), plus `nosniff`,
  `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer` headers.
- Each request emits one timing log line with method, path, status, duration and request id.
- OpenAPI docs are grouped by Operations, Authentication, Events and Bookings at `/docs`.
- The page includes labelled controls, dialog semantics, Escape-to-close, visible focus rings and a
  skip link.

## API

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Obtain a JWT |
| GET | `/api/auth/me` | User | Current profile and role |
| GET | `/api/events` | User | List upcoming events |
| GET | `/api/events/search` | User | Filter by `q`, `venue`, `category`, `min_price`, `max_price`, `start`, `end` |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/{id}` | Admin | Update an event |
| DELETE | `/api/events/{id}` | Admin | Delete an event without bookings |
| POST | `/api/events/{id}/add-seats` | Admin | Increase availability |
| POST | `/api/events/{id}/book` | User | Book `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | User | Own bookings |
| POST | `/api/bookings/{id}/cancel` | Owner | Cancel before the event starts |

## Project structure

```text
backend/
  app/
    main.py          # app assembly, middleware and router wiring
    routers/         # operations, auth, events, bookings
    models.py        # SQLAlchemy models
    schemas.py       # request/response models and UTC serialization
    security.py      # hashing and JWTs
    dependencies.py  # current user / admin guards
    timeutils.py     # shared UTC normalization
    config.py        # environment settings
    database.py      # engine and session
  tests/test_api.py  # API and business-rule tests
frontend/
  src/
    components/      # Auth, Discover, Bookings, Admin, modals
    lib/format.ts    # currency, dates, cancellation rules
    lib/eventView.ts # sorting, countdowns and availability labels
    api.ts           # typed API client and session storage
    App.tsx          # shell and state orchestration
docs/
  screenshots/       # final application screenshots
  architecture.md    # diagrams, decisions and trade-offs
  assessment-compliance.md  # every brief requirement -> evidence
  tdd-evidence.md    # red/green commit table and verifier
  principles.md      # six principles mapped to evidence
  feedback-log.md    # feedback received and the change it caused
  ai-collaboration.md # how AI was used, rejected and verified
  engineering-journal.md # dated build log and next steps
  interview-guide.md # likely questions mapped to evidence
  market-analysis.md # patterns reviewed and what was adopted
  photo-credits.md   # Unsplash category photography
  test-report.md     # test results and coverage
  test-output.txt    # raw pytest output
  planning/          # Obsidian vault: specs, test plan, ADRs, traceability
scripts/
  verify_tdd.py      # checks out red/green commits and verifies them
CONTRIBUTING.md      # commit, review, pairing and AI workflow
prompts/             # public ChatGPT conversation link
```

## Design notes

- **Editorial design system.** Fraunces display type, Manrope interface type, a forest/lime/coral
  palette, poster-style event cards, perforated ticket stubs, a live ticker and restrained motion
  (with `prefers-reduced-motion` support). The layout is responsive from 430px to desktop.
- **Atomic seat updates.** Booking runs `UPDATE events SET seats_available = seats_available - :n
  WHERE id = :id AND seats_available >= :n` and checks `rowcount`, which avoids lost updates even
  with concurrent requests.
- **Price snapshot.** `total_price` is calculated from the event price at booking time, so later
  price changes do not rewrite history.
- **UTC storage, local display.** The API always returns timezone-aware UTC timestamps; the UI
  converts them to the viewer's local time.
- **Explicit authorization.** `current_user` and `admin_user` dependencies keep role checks out of
  the handlers, and ownership is checked on cancellation.
- **Operable by default.** Health and readiness probes, request IDs, timing logs and security
  headers are part of the service, not an afterthought.
- **Accessible UI.** Forms are labelled, dialogs announce their role, Escape closes them, focus is
  visible and a skip link bypasses navigation.

## Planning vault (Obsidian)

The product spec, technical spec, test plan, delivery plan, risk register, decision records and
traceability matrix live in [`docs/planning/`](docs/planning/). Open that folder as an Obsidian vault
and start at [`00-project-home.md`](docs/planning/00-project-home.md). The vault also contains the
project-start baseline ([spec](docs/planning/00a-pre-project-spec.md) and
[test plan](docs/planning/03a-pre-project-test-plan.md)), the
[six-principles map](docs/planning/01a-six-principles.md) and an interactive
[project canvas](docs/planning/10-project-graph.canvas). The notes use plain Markdown, wikilinks,
callouts and Mermaid, so they also read correctly on GitHub.

## TDD workflow

The backend suite covers every rule in the brief: authentication, admin-only operations, unique
event codes, event listing/search, ticket validation, overbooking, past events, price snapshots,
booking ownership, double cancellation, cancellation after start, and seat restoration.

The history follows Red → Green → Refactor feature by feature. Each test commit fails when checked
out, and the next implementation commit turns the suite green. For example, the registration tests
fail (6 failures) before the auth router exists and pass (10 tests) in the next commit. Event
management goes from 8 failures to 18 passing; search 2 → 20; booking 7 → 27; cancellation 3 → 30;
booking details and UTC serialization 2 → 32. Auth, events and UTC handling also have explicit
refactor commits. The same pattern is used for the frontend helper tests: they fail before the
client exists and pass with the SPA commit.

The full commit-by-commit receipt and an executable verifier live in
[`docs/tdd-evidence.md`](docs/tdd-evidence.md). Run
`backend\.venv\Scripts\python.exe scripts\verify_tdd.py` to check all 12 red/green states yourself.
This is engineering evidence, not the product surface — the screenshots above are what a user sees.

## The six guiding principles

| Principle | Evidence in this repository |
| --- | --- |
| **Relentless Pursuit of Quality with Pragmatism**<br>*High standards, without analysis paralysis.* | Executable red→green history, 58 tests at 92%, one correct conditional seat update |
| **Extreme Ownership**<br>*Pick it up, own it to production, including when it breaks.* | Health/readiness probes, request IDs, security headers, runbook, documented limits |
| **Proactive Collaboration**<br>*Remote work is a team sport. We pair every day.* | Small reviewable commits, `CONTRIBUTING.md`, PR template, issue forms |
| **Active Pursuit of Mastery**<br>*Learn the rules, bend them, then master them.* | Refactor commits, architecture diagrams, engineering journal, future work |
| **Give, Invite, and Act on Feedback**<br>*Feedback happens daily, not once a year in a review.* | `docs/feedback-log.md` with real findings and the change each caused |
| **Create Ecstatic Customers**<br>*Our first client from 2020 is still with us.* | Quick filters, countdowns, clear totals, accessible dialogs, screenshots |

Full evidence and a per-principle verification map: [docs/principles.md](docs/principles.md).

## My AI Usage

**Tools used**
- **ChatGPT** — used for architecture planning, implementation, tests, debugging and documentation
  across the starter and final assessment pass. The original conversation is linked in
  [`prompts/chatgpt-session.md`](prompts/chatgpt-session.md).

**How I used the tools**
- I asked the agent to read the assessment PDF and compare it with the existing application, then
  close the gaps rather than rewrite everything.
- I used tests as the contract: the agent added failing tests for booking details, profile restore
  and UTC timestamps, ran them to confirm red, implemented the change and ran the suite to green.
- I used the browser automation to exercise the real UI (admin create/edit/delete, add seats,
  booking, cancellation, role-based navigation) before trusting the implementation.
- I reviewed the generated code, changed the design where needed, and kept the project running
  locally so every flow could be checked end to end.

**Reflection**
AI dramatically shortened the loop from requirement to working software, especially for
boilerplate UI and repetitive tests. The risk is accepting plausible-looking code without proving
it. The timezone bug is a good example: the UI looked correct until an event was created and
displayed at the wrong hour. Writing the assertion first, seeing it fail, and then fixing the
serializer made the change trustworthy. I am responsible for understanding and maintaining every
file in this repository.

The public ChatGPT share link is in [`prompts/chatgpt-session.md`](prompts/chatgpt-session.md),
along with the original AI-usage note. The full story — what AI accelerated, what I rejected, and how
each change was verified — is in [`docs/ai-collaboration.md`](docs/ai-collaboration.md).

## Submission notes

- The repository is self-contained; no secrets or local databases are committed.
- Run `git bundle create <your-name>.bundle --all` from the project root if submitting a bundle.
- Deployment notes for the local preview are in [DEPLOYMENT.md](DEPLOYMENT.md).




