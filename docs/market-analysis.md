# Market Scan: Event Booking Patterns

Reviewed the public product patterns (not the code) of Eventbrite, Ticketmaster, BookMyShow, Luma,
DICE and Meetup, then adopted the ones that fit a small, flat-price ticket kata.

## What the sites do well

| Site | Patterns worth borrowing |
| --- | --- |
| **Eventbrite** | Image-led cards, date/category discovery, “save” affordance, clear price and venue, follow organiser |
| **Ticketmaster** | Strong filters and sorting, explicit sold-out states, price and date ranges, trust signals |
| **BookMyShow** | City/date tabs, prominent **Book** CTA, offers and urgency, mobile-first listing |
| **Luma** | Minimal event page, add-to-calendar, share, host identity, clean RSVP |
| **DICE** | Mobile-first discovery, saved events, availability pressure, editorial photography |
| **Meetup** | Interest-led discovery, attendee counts and social proof, group identity |

## What we adopted

| Pattern | Where it lives now |
| --- | --- |
| Photographic, image-led event cards | `Discover.tsx`, `eventMedia.ts`, local category photos |
| Date tabs: All / Today / Tomorrow / Weekend / Month | `discovery.ts`, date tabs above the lineup |
| Save events and filter by Saved | `savedIds` in `App.tsx`, heart buttons, Saved chip |
| Clear sold-out / selling-fast states | `availabilityLabel`, disabled book buttons |
| Event detail with facts, policies, save, calendar | `EventDetailModal.tsx` |
| A real confirmation receipt with reference | `BookingConfirmationModal.tsx` |
| Add to calendar (.ics) | `calendar.ts`, detail and confirmation |
| Checkout trust signals | instant confirmation and cancellation note in `BookingModal` |
| Operator view with thumbnails and category mix | `AdminEvents.tsx` |
| Category discovery as a moving photo craft | `Discover.tsx`, category marquee |

## What we deliberately did not copy

- **City selector / geosearch** — needs a real city or coordinates field, geocoding and data. The
  current model only has a venue string; faking a city would be worse than omitting it.
- **Seat maps and ticket tiers** — the kata has one flat price and a seat count, not a seating plan.
- **Payments and fees** — outside the brief; the total is shown and locked without a payment step.
- **Ratings, reviews and attendee counts** — would need moderation and real data. We show real
  availability instead of invented social proof.
- **Organiser profiles and deep links** — no organiser model or router; the next honest step would
  add `?event=<id>` routing and a host table.
- **Countdown pressure tactics** — countdowns are informational, not fake scarcity.

## The outcome

The app now reads like a booking product rather than a CRUD demo: photographs lead, date tabs narrow
the calendar, saving is one tap, checkout has a receipt and a calendar file, and the admin view
looks like an operator dashboard. See the refreshed screenshots in
[`screenshots/`](screenshots/).
