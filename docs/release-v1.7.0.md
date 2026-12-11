## EventFlow v1.7.0 — reserved seating and payments

A full ticketing product: discover by mood, choose a venue-specific seat, hold it, pay with a
simulated card and receive one ticket per seat.

### Seating and venues
- Party-first flow: showtime → party size → Smart Match or manual seats → hold → checkout → tickets
- Six layouts: standing room, straight conference/workshop rows, rectangular theatre blocks, circular
  stadium bowl and half-circle comedy
- Standard numbered seats, section tiers and a seat story with view score and togetherness
- Position-based pricing: theatre front high → middle medium → back low; stadium lower high →
  middle medium → upper low
- General admission for party and music events, with no seat map

### Payments and admin
- Simulated card checkout with success and decline test cards; card numbers are never stored
- Per-booking payment reference, receipt and per-seat ticket codes
- Admin control room with revenue, confirmed bookings, seats sold, active holds, recent bookings
  and payments
- Reserved and standing show publishing with layout and capacity

### Product
- Dark “future signal” theme by default, persistent light theme
- Flow Intelligence moods and “Surprise me” discovery
- React Router URLs for discover, events, booking, bookings, ticket details and manage
- Same-origin production container and a Render blueprint with first-boot demo seeding

### Engineering
- FastAPI + SQLAlchemy + PostgreSQL/SQLite, React 19 + TypeScript + Vite
- 58 backend tests at 92%, 36 frontend tests, production build green, CI green
- 10-minute holds, idempotent confirmation, atomic seat updates and owner-only ticket access

Full documentation: <https://github.com/LOKESHPJ/eventflow-incubyte>
