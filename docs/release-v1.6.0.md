## EventFlow v1.6.0 (historical)

> Historical release notes. The current build is documented in [release-v1.7.0.md](release-v1.7.0.md).

A production-minded event ticketing experience: discover by category and date, save events, book
with an atomic seat rule, and manage the calendar from an operator workspace.

### Discover
- Image-led event cards with local category photography and a readable editorial overlay
- Moving category craft — tap Live music, Big ideas, Theatre, Sports, Comedy or Workshops to filter the lineup
- Date tabs: All dates, Today, Tomorrow, This weekend, This month
- Search, venue/category/price/date filters, sorting, countdowns and saved events
- Featured event pass in the hero and a full event detail with policies and calendar export

### Book and manage
- Atomic seat reservation with a price snapshot and clear sold-out states
- Checkout trust signals and a confirmation receipt with a reference (`EF-0005`)
- Add to calendar (`.ics`) from the event detail and confirmation
- My bookings with event names, totals and cancellation only while valid

### Admin
- Create, edit and delete events; add seats
- Capacity, average price and category mix at a glance
- Event thumbnails and fast row actions

### Engineering
- FastAPI + SQLAlchemy + PostgreSQL/SQLite, React + TypeScript + Tailwind
- 32 backend tests at 99%, 21 frontend tests, GitHub Actions green
- Accessible, responsive, documented; requirement matrix and market scan in `docs/`

Full documentation: <https://github.com/LOKESHPJ/eventflow-incubyte>
