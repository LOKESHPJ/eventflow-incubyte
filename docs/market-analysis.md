# Market Scan: Event Booking & Reserved-Seating Patterns

Reviewed the public product patterns (not code, assets or branding) of BookMyShow, Ticketmaster,
SeatGeek, Fandango, Eventbrite, AXS, DICE, Luma, Paytm Insider and District. The goal is not to
clone any one of them. The goal is to keep the patterns people already understand, then make the
decision layer around them distinctly EventFlow.

> Assumptions: hold durations, queue mechanics, fee rules and internal ranking algorithms are not
> public. Where a platform does not document a behaviour, this document treats it as an assumption,
> not as a copied rule.

## 1. What each platform gets right

| Platform | Reserved-seating pattern worth learning from | What EventFlow keeps | What EventFlow rejects |
| --- | --- | --- | --- |
| **BookMyShow** | Date strip â†’ venue â†’ showtime list â†’ **â€œHow many seats?â€** â†’ seat map with row letters, aisle-split blocks, tier price labels and Available / Sold / Bestseller / Selected states | Quantity-first flow, showtime list, tier labels, aisle-aware map, a visible hold countdown | Pink clone styling, bestseller upsell, urgency theatre, hidden convenience fees |
| **Ticketmaster** | Quantity first, interactive map with zoom/pan, map-or-list fallback, accessible-seat filter, â€œview from seatâ€, clear fees | Accessible preference, zoomable map, selected-seat chips as a list fallback, view score in the seat story | Queue pressure, resale complexity, fee surprises |
| **SeatGeek** | Deal Score blends price, location and value; â€œview from seatâ€ photos; mobile map | Explainable value: a seat story with view score and togetherness, not an opaque score | Proprietary score with no explanation, photo libraries we do not have |
| **Fandango** | Date â†’ theatre â†’ showtime â†’ reserved seats, persistent order summary | Showtime-first flow, sticky order summary, simple checkout | Add-on upsells and convenience-fee surprises |
| **Eventbrite** | Ticket tiers, organiser identity, QR-style tickets, clear confirmation | Tier pricing, unique ticket codes, confirmation and My Bookings | Fee opacity, forced account friction |
| **AXS** | Premium sections, interactive maps, accessible inventory | VIP / Premium / Regular / Accessible tiers, accessible seat preference | Overly complex venue navigation |
| **DICE / Luma** | Mobile-first, minimal event page, saved events, fast RSVP | Saved events, mobile-first sheets, uncluttered steps | Fake scarcity, waitlist complexity for this scope |
| **Paytm Insider** | Date/venue filters, seat selection, INR pricing, regional events | INR pricing, date and price filters, venue showtimes | Promo clutter, aggressive cross-sell |
| **District** | Quantity picker, seat view helpers, group selection | Quantity-first, group-aware selection | Third-party extension dependence |

### The pattern that repeats everywhere

The strongest booking flows agree on one sequence:

1. **Choose the showtime.**
2. **Choose the party size before the map.**
3. **Pick exact seats, with availability states and a price tier.**
4. **Hold the seats with a visible, server-authoritative countdown.**
5. **Check out and receive a unique ticket per seat.**

BookMyShowâ€™s quantity step is not accidental. Public UX analysis of the flow notes that a
quantity-first modal reduces taps for groups: a party of 10 should not have to tap 10 seats just to
tell the system how many people are coming. Ticketmaster and Fandango follow the same
quantity-before-map pattern.

## 2. What EventFlow adopted

| Pattern | Where it lives |
| --- | --- |
| Date strip, venue list, green showtime buttons | `SeatBookingModal.tsx`, `showtimes.ts` |
| Party size before the seat map | â€œHow many seats?â€ card, `partySize` / `pendingSize` |
| Row letters, aisle-split blocks, numbered seats | `SeatMapView.tsx` |
| Tier price labels above each block | `SeatMapView.tsx` |
| Available / Sold / Smart pick / Selected / Accessible legend | `SeatMapView.tsx` |
| Accessible seats and accessible Smart Match preference | `SeatMapView.tsx`, `seating.recommend_seats` |
| Zoomable map and selected-seat chips | `SeatMapView.tsx`, `SeatBookingModal.tsx` |
| Visible hold countdown and release | `SeatBookingModal.tsx`, `seat_holds` |
| Server-side atomic hold and confirmation | `services/seating.py`, `routers/seating.py` |
| Unique ticket code per seat | `BookingItem`, `Ticket`, `booking detail` |
| Transparent all-in pricing, no fake fees | Summary, checkout, `price-lines` |
| Saved events and mobile-friendly flow | `savedIds`, responsive CSS |

### Layout grammar: the room decides the map

The booking flow stays the same, but the map is not forced into one shape:

| Room / category | Layout | Behaviour |
| --- | --- | --- |
| Party, music, standing shows | **Standing room** | No seat map. Party size â†’ general-admission checkout. |
| Conference, workshop | **Straight rows** | Row letters, centre aisle, tier price labels. |
| Theatre | **Rectangular theatre blocks** | Orchestra, mezzanine and balcony blocks with aisles, numbered seats and tier prices. |
| Sports | **Circular stadium bowl** | Concentric rings around a central field, with a tier legend. |
| Comedy | **Half circle** | Arc rows facing a curved stage, with a tier legend. |

This is deliberate. A standing-room gig with a fake seat grid is dishonest; a stadium forced into
straight rows is unusable. EventFlow keeps the same showtime â†’ party size â†’ checkout contract and
lets the venue layout change underneath it. The backend layout keys are `standing`, `theatre`,
`workshop`, `stadium` and `comedy`.

### Price bands follow the room

Price is a property of the seat, not just the section:

- **Stadium:** lower bowl high, middle bowl medium, upper bowl low.
- **Theatre:** front/top rows high, middle rows medium, back/end rows low.
- **Entry screens:** event cards and event details hide prices. The exact seat price appears only
  once the user is choosing seats, then carries through the summary, hold and checkout.

This keeps discovery focused on the event, while the booking step stays fully transparent.

### Mood-first personalisation

Most ticketing sites ask “what do you want to see?”. EventFlow also asks “how do you feel?”.
Electric, Curious, Laugh, Dramatic, Competitive and Hands-on moods filter the lineup and adapt the
live signal. The recommendation is real availability, not invented social proof.

### Payment realism without pretending

The demo checkout uses a realistic card form, Luhn/expiry/CVV validation and success/decline test
cards. It is explicitly simulated: no card data is stored and no money moves. Confirmed bookings
still receive a payment reference, which gives the admin control room real payment activity to
display and leaves a clean seam for a real provider later.

## 3. The unique EventFlow model: party-first, preference-led seating

Most platforms optimise for **â€œwhich seat is popular?â€** or **â€œwhich listing is the best deal?â€**.
EventFlow optimises for **â€œwhat does this group actually need?â€**

### Step 1 â€” Showtime
Pick a date and venue, then a showtime. The date strip and venue list are familiar on purpose.

### Step 2 â€” Party size and a preference
Choose 1â€“10 seats, then tell Smart Match what matters:

| Preference | What it optimises |
| --- | --- |
| **Together** | Consecutive seats in the best available section |
| **Best view** | Highest view score, closest to the stage and centre |
| **Aisle** | Seats next to a row edge or the mapâ€™s centre aisle |
| **Budget** | Lowest all-in total for the whole party |
| **Accessible** | Step-free seats only, with the same group logic |

This is deliberately different from BookMyShowâ€™s Bestseller Seats. Bestseller is a popularity
signal. EventFlowâ€™s Smart Match is a **stated preference**, and every recommendation comes with a
plain-language reason.

### Step 3 â€” Explained recommendations
The server ranks consecutive seat windows and returns the best group plus a reason such as:

- â€œ2 consecutive seats in VIP (VIP), close to the stage and centre.â€
- â€œ2 seats with the strongest stage view in VIP â€” about 100% visibility.â€
- â€œ2 aisle seats in Regular, easy to reach without climbing over the row.â€
- â€œThe lowest total for 2 seats â€” â‚¹3,000 all-in in Regular.â€

The map marks the recommendation as a **Smart pick** (coral outline). The user can accept it,
change one seat, or ask for a different preference.

### Step 4 â€” Seat story
After selection, the summary explains the seats in human terms:

- section and row
- view score out of 100
- whether the group is side by side or split
- a one-line view description
- a one-tap **Smart Match my group** action if the group is split

This borrows the *intent* of Ticketmasterâ€™s â€œview from seatâ€ and SeatGeekâ€™s Deal Score, without
pretending to have photos or proprietary market data.

### Step 5 â€” Hold, checkout, ticket
The server holds the exact seats for 10 minutes, rejects conflicts with `409`, and issues one unique
ticket code per seat after confirmation. The countdown is server-authoritative; the frontend timer is
display only.

### How the model compares

| Capability | BookMyShow | Ticketmaster | SeatGeek | EventFlow |
| --- | --- | --- | --- | --- |
| Quantity before map | Yes | Yes | Varies | **Yes** |
| Exact seat map | Yes | Yes | Yes | **Yes** |
| Layout adapts to the room | Mostly cinema screens | Venue-specific | Venue-specific | **Yes — standing, rectangular theatre, straight rows, circular bowl, half-circle** |
| Aisle-aware map | Yes | Yes | Yes | **Yes** |
| Price tiers | Yes | Yes | Yes | **Yes** |
| Accessible seats | Yes | Yes | Yes | **Yes** |
| Preference-led group match | No (popularity signal) | Filters only | Deal score only | **Yes â€” Together / View / Aisle / Budget / Accessible** |
| Explanation for the pick | Limited | Limited | Score only | **Yes â€” plain-language reason** |
| Seat story for the group | No | View preview | View photos | **Yes â€” view score + togetherness** |
| Transparent all-in price | Fees can surprise | Fees can surprise | Fees can surprise | **Yes â€” no fake fees** |
| Server-enforced hold | Yes | Yes | Yes | **Yes** |

## 4. What we deliberately did not copy

- **Queue pressure and fake scarcity.** No artificial â€œ3 people are lookingâ€ messages. Availability
  is real and server-derived.
- **Hidden fees.** The total is the total. The booking fee is shown as â‚¹0.
- **Real payments.** The checkout is explicitly a simulation; no card data is collected.
- **Resale and transfers.** Out of scope and would need ownership and fraud rules.
- **3D seat photos.** We do not have a photo library, so we use a transparent view score instead of
  pretending to show a real sightline.
- **City/geosearch.** The data model still has a venue string, not a city or coordinates. Faking a
  city selector would be worse than omitting it.
- **Ratings and reviews.** Would need moderation and real data; availability is the honest signal.
- **Companion-seat pairing.** Ticketmaster and AXS support wheelchair + companion inventory. We
  support accessible seats and an accessible preference, but companion pairing is a clear next step.

## 5. Concurrency and trust

The seat map is only useful if it is true. EventFlow therefore treats the server as the source of
truth:

- Hold creation is one transaction with a conditional `UPDATE ... WHERE status = 'available'`.
  If the row count does not match the request, the hold rolls back and returns `409`.
- Confirmation claims the hold exactly once (`status = 'active'` â†’ `'confirmed'`) and moves all held
  seats to booked in the same transaction.
- Unique `(show_id, seat_id)` inventory prevents duplicate seat rows.
- Expired holds are released lazily before map/hold/confirm reads, and the server owns the expiry
  time.
- Confirmation is idempotent; retrying a confirmed hold returns the existing booking.
- Booking details and ticket lookup are owner-only (admins may inspect).

## 6. Future work

1. Companion seats for accessible bookings.
2. A real â€œview from seatâ€ illustration generated from seat coordinates.
3. Map/list fallback for very large venues and screen readers.
4. Waitlist and release notifications when a held seat expires.
5. Real payment provider and refunds.
6. Analytics-driven â€œpopular near youâ€ as an optional signal, clearly labelled as popularity rather
   than a guarantee.

## 7. Outcome

The app now supports the full booking type people expect from a modern ticketing product â€” showtime
â†’ party size â†’ exact seats â†’ hold â†’ checkout â†’ ticket â€” while the decision layer is recognisably
EventFlow: preference-led, explainable and transparent. See the refreshed screenshots in
[`screenshots/`](screenshots/).

