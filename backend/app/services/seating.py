from datetime import datetime, timedelta, timezone
from secrets import token_hex

from fastapi import HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from .. import models
from ..config import HOLD_MINUTES, MAX_TICKETS_PER_HOLD
from ..timeutils import as_utc


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _seat_label(section: models.VenueSection, seat: models.Seat) -> str:
    return f"{section.code}-{seat.row_label}{seat.seat_number}"


def _available_count(db: Session, show_id: int) -> int:
    return int(db.scalar(
        select(func.count()).select_from(models.ShowSeat).where(
            models.ShowSeat.show_id == show_id,
            models.ShowSeat.status == "available",
        )
    ) or 0)


def _show_out(db: Session, show: models.Show) -> dict:
    price_range = db.execute(
        select(func.min(models.ShowSeat.price_cents), func.max(models.ShowSeat.price_cents))
        .where(models.ShowSeat.show_id == show.id)
    ).one()
    general = show.booking_mode == "general"
    fallback_price = int(round(show.event.ticket_price * 100)) if general and show.event else 0
    return {
        "id": show.id,
        "event_id": show.event_id,
        "venue_id": show.venue_id,
        "venue_name": show.venue.name if show.venue else "Venue",
        "venue_address": show.venue.address if show.venue else "",
        "starts_at": show.starts_at,
        "doors_at": show.doors_at,
        "booking_mode": show.booking_mode,
        "capacity": show.capacity,
        "status": show.status,
        "available_seats": show.event.seats_available if general and show.event else _available_count(db, show.id),
        "min_price_cents": price_range[0] or fallback_price,
        "max_price_cents": price_range[1] or fallback_price,
    }


def release_expired_holds(db: Session) -> int:
    """Release any active hold whose server-side expiry has passed."""
    now = _now()
    holds = db.scalars(select(models.SeatHold).where(models.SeatHold.status == "active")).all()
    released = 0
    for hold in holds:
        if as_utc(hold.expires_at) <= now:
            db.execute(
                update(models.ShowSeat)
                .where(models.ShowSeat.hold_id == hold.id, models.ShowSeat.status == "held")
                .values(status="available", hold_id=None, version=models.ShowSeat.version + 1)
            )
            hold.status = "expired"
            released += 1
    if released:
        db.commit()
    return released


def list_shows(db: Session, event_id: int) -> list[dict]:
    release_expired_holds(db)
    event = db.get(models.Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    shows = db.scalars(
        select(models.Show)
        .options(joinedload(models.Show.venue))
        .where(models.Show.event_id == event_id)
        .order_by(models.Show.starts_at)
    ).all()
    return [_show_out(db, show) for show in shows]


def get_seatmap(db: Session, show_id: int) -> dict:
    release_expired_holds(db)
    show = db.scalar(
        select(models.Show)
        .options(joinedload(models.Show.venue))
        .where(models.Show.id == show_id)
    )
    if not show:
        raise HTTPException(status_code=404, detail="Show not found")

    sections = db.scalars(
        select(models.VenueSection)
        .where(models.VenueSection.venue_id == show.venue_id)
        .order_by(models.VenueSection.sort_order, models.VenueSection.id)
    ).all()

    rows = db.execute(
        select(models.ShowSeat, models.Seat, models.VenueSection)
        .join(models.Seat, models.Seat.id == models.ShowSeat.seat_id)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.ShowSeat.show_id == show_id)
        .order_by(models.VenueSection.sort_order, models.Seat.row_label, models.Seat.seat_number)
    ).all()

    seats = [
        {
            "id": seat.id,
            "show_seat_id": show_seat.id,
            "section_id": section.id,
            "section_name": section.name,
            "section_code": section.code,
            "tier": seat.price_tier or section.tier,
            "row_label": seat.row_label,
            "seat_number": seat.seat_number,
            "x": seat.x,
            "y": seat.y,
            "kind": seat.kind,
            "view_score": seat.view_score,
            "price_cents": show_seat.price_cents,
            "status": show_seat.status,
            "seat_label": _seat_label(section, seat),
        }
        for show_seat, seat, section in rows
    ]

    return {
        "show": _show_out(db, show),
        "sections": sections,
        "seats": seats,
        "stage_label": {"stadium": "FIELD", "workshop": "WORKSHOP", "comedy": "STAGE"}.get(
            show.venue.layout_key if show.venue else "theatre", "STAGE"
        ),
        "layout_key": show.venue.layout_key if show.venue else "theatre",
        "hold_minutes": HOLD_MINUTES,
        "max_tickets": MAX_TICKETS_PER_HOLD,
    }


def _load_selected(db: Session, show_id: int, seat_ids: list[int]):
    rows = db.execute(
        select(models.ShowSeat, models.Seat, models.VenueSection)
        .join(models.Seat, models.Seat.id == models.ShowSeat.seat_id)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.ShowSeat.id.in_(seat_ids), models.ShowSeat.show_id == show_id)
    ).all()
    return rows


def _hold_out(db: Session, hold: models.SeatHold) -> dict:
    rows = db.execute(
        select(models.SeatHoldItem, models.ShowSeat, models.Seat, models.VenueSection)
        .join(models.ShowSeat, models.ShowSeat.id == models.SeatHoldItem.show_seat_id)
        .join(models.Seat, models.Seat.id == models.ShowSeat.seat_id)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.SeatHoldItem.hold_id == hold.id)
        .order_by(models.VenueSection.sort_order, models.Seat.row_label, models.Seat.seat_number)
    ).all()
    seats = [
        {
            "show_seat_id": show_seat.id,
            "seat_id": seat.id,
            "seat_label": _seat_label(section, seat),
            "section_name": section.name,
            "tier": seat.price_tier or section.tier,
            "row_label": seat.row_label,
            "seat_number": seat.seat_number,
            "price_cents": item.price_cents,
        }
        for item, show_seat, seat, section in rows
    ]
    return {
        "id": hold.id,
        "show_id": hold.show_id,
        "status": hold.status,
        "expires_at": hold.expires_at,
        "total_cents": hold.total_cents,
        "seats": seats,
        "booking_id": hold.booking_id,
    }


def create_hold(db: Session, user: models.User, show_id: int, seat_ids: list[int], idempotency_key: str | None = None) -> dict:
    release_expired_holds(db)

    if len(seat_ids) != len(set(seat_ids)):
        raise HTTPException(status_code=400, detail="Duplicate seats selected")
    if len(seat_ids) > MAX_TICKETS_PER_HOLD:
        raise HTTPException(status_code=400, detail=f"You can select at most {MAX_TICKETS_PER_HOLD} seats")

    show = db.scalar(select(models.Show).options(joinedload(models.Show.event)).where(models.Show.id == show_id))
    if not show:
        raise HTTPException(status_code=404, detail="Show not found")
    if show.status != "scheduled":
        raise HTTPException(status_code=409, detail="This show is not on sale")
    if show.booking_mode != "reserved":
        raise HTTPException(status_code=400, detail="This show uses general admission")
    if as_utc(show.starts_at) <= _now():
        raise HTTPException(status_code=400, detail="This show has already started")

    if idempotency_key:
        existing = db.scalar(select(models.SeatHold).where(
            models.SeatHold.user_id == user.id,
            models.SeatHold.idempotency_key == idempotency_key,
        ))
        if existing:
            return _hold_out(db, existing)

    rows = _load_selected(db, show_id, seat_ids)
    if len(rows) != len(seat_ids):
        raise HTTPException(status_code=404, detail="One or more seats do not belong to this show")

    unavailable = [_seat_label(section, seat) for show_seat, seat, section in rows if show_seat.status != "available"]
    if unavailable:
        raise HTTPException(status_code=409, detail=f"Seats no longer available: {', '.join(unavailable)}")

    total_cents = sum(show_seat.price_cents for show_seat, _, _ in rows)
    hold = models.SeatHold(
        user_id=user.id,
        show_id=show_id,
        status="active",
        expires_at=_now() + timedelta(minutes=HOLD_MINUTES),
        total_cents=total_cents,
        idempotency_key=idempotency_key,
    )
    db.add(hold)
    db.flush()

    result = db.execute(
        update(models.ShowSeat)
        .where(
            models.ShowSeat.id.in_(seat_ids),
            models.ShowSeat.show_id == show_id,
            models.ShowSeat.status == "available",
        )
        .values(status="held", hold_id=hold.id, version=models.ShowSeat.version + 1)
    )
    if result.rowcount != len(seat_ids):
        db.rollback()
        raise HTTPException(status_code=409, detail="Some seats were just taken. Refresh the map and try again.")

    for show_seat, _, _ in rows:
        db.add(models.SeatHoldItem(hold_id=hold.id, show_seat_id=show_seat.id, price_cents=show_seat.price_cents))

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Could not reserve those seats. Please try again.")
    db.refresh(hold)
    return _hold_out(db, hold)


def get_hold(db: Session, user: models.User, hold_id: int) -> dict:
    release_expired_holds(db)
    hold = db.get(models.SeatHold, hold_id)
    if not hold:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if hold.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only view your own reservation")
    return _hold_out(db, hold)


def release_hold(db: Session, user: models.User, hold_id: int) -> dict:
    release_expired_holds(db)
    hold = db.get(models.SeatHold, hold_id)
    if not hold:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if hold.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only release your own reservation")
    if hold.status == "confirmed":
        raise HTTPException(status_code=409, detail="This reservation is already confirmed")
    if hold.status == "active":
        db.execute(
            update(models.ShowSeat)
            .where(models.ShowSeat.hold_id == hold.id, models.ShowSeat.status == "held")
            .values(status="available", hold_id=None, version=models.ShowSeat.version + 1)
        )
        hold.status = "released"
        db.commit()
    return _hold_out(db, hold)


def _booking_detail(db: Session, booking: models.Booking) -> dict:
    items = db.execute(
        select(models.BookingItem, models.Ticket)
        .outerjoin(models.Ticket, models.Ticket.booking_item_id == models.BookingItem.id)
        .where(models.BookingItem.booking_id == booking.id)
        .order_by(models.BookingItem.id)
    ).all()

    show = None
    venue_name = None
    show_starts_at = None
    if items:
        show_seat = db.get(models.ShowSeat, items[0][0].show_seat_id)
        if show_seat:
            show = db.get(models.Show, show_seat.show_id)
            if show:
                venue_name = show.venue.name if show.venue else None
                show_starts_at = show.starts_at

    payment = db.scalar(
        select(models.Payment)
        .where(models.Payment.booking_id == booking.id)
        .order_by(models.Payment.id.desc())
    )

    return {
        "id": booking.id,
        "event_id": booking.event_id,
        "event_name": booking.event_name,
        "event_starts_at": booking.event_starts_at,
        "tickets": booking.tickets,
        "total_price": booking.total_price,
        "booked_at": booking.booked_at,
        "status": booking.status,
        "reference": f"EF-{booking.id:04d}",
        "venue_name": venue_name,
        "show_starts_at": show_starts_at,
        "payment_reference": payment.reference if payment else None,
        "payment_status": payment.status if payment else None,
        "items": [
            {
                "seat_label": item.seat_label,
                "price_cents": item.price_cents,
                "ticket_code": ticket.code if ticket else item.ticket_code,
            }
            for item, ticket in items
        ],
    }


def get_booking_detail(db: Session, user: models.User, booking_id: int) -> dict:
    booking = db.get(models.Booking, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only view your own booking")
    return _booking_detail(db, booking)


def confirm_hold(db: Session, user: models.User, hold_id: int) -> dict:
    release_expired_holds(db)
    hold = db.get(models.SeatHold, hold_id)
    if not hold:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if hold.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only confirm your own reservation")
    if hold.status == "confirmed" and hold.booking_id:
        booking = db.get(models.Booking, hold.booking_id)
        return _booking_detail(db, booking)
    if hold.status != "active":
        raise HTTPException(status_code=409, detail="This reservation is no longer active")
    if as_utc(hold.expires_at) <= _now():
        release_hold(db, user, hold.id)
        raise HTTPException(status_code=409, detail="This reservation has expired")

    rows = db.execute(
        select(models.SeatHoldItem, models.ShowSeat, models.Seat, models.VenueSection)
        .join(models.ShowSeat, models.ShowSeat.id == models.SeatHoldItem.show_seat_id)
        .join(models.Seat, models.Seat.id == models.ShowSeat.seat_id)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.SeatHoldItem.hold_id == hold.id)
        .order_by(models.VenueSection.sort_order, models.Seat.row_label, models.Seat.seat_number)
    ).all()
    if not rows:
        raise HTTPException(status_code=409, detail="This reservation has no seats")

    for _, show_seat, _, _ in rows:
        if show_seat.status != "held" or show_seat.hold_id != hold.id:
            db.rollback()
            raise HTTPException(status_code=409, detail="One or more seats are no longer held. Please choose again.")

    show = db.get(models.Show, hold.show_id)
    if not show:
        raise HTTPException(status_code=409, detail="Show no longer exists")

    booking = models.Booking(
        user_id=user.id,
        event_id=show.event_id,
        tickets=len(rows),
        total_price=hold.total_cents / 100,
        status="confirmed",
    )
    db.add(booking)
    db.flush()

    for item, show_seat, seat, section in rows:
        code = token_hex(6).upper()
        booking_item = models.BookingItem(
            booking_id=booking.id,
            show_seat_id=show_seat.id,
            seat_label=_seat_label(section, seat),
            price_cents=item.price_cents,
            ticket_code=code,
        )
        db.add(booking_item)
        db.flush()
        db.add(models.Ticket(booking_item_id=booking_item.id, code=code))

    db.add(models.Payment(
        booking_id=booking.id,
        amount_cents=hold.total_cents,
        reference=f"SIM-{token_hex(6).upper()}",
    ))
    db.flush()

    # Claim the hold exactly once. A concurrent confirmation loses this race and
    # rolls back its uncommitted booking instead of issuing duplicate tickets.
    claimed = db.execute(
        update(models.SeatHold)
        .where(models.SeatHold.id == hold.id, models.SeatHold.status == "active")
        .values(status="confirmed", booking_id=booking.id)
    )
    if claimed.rowcount != 1:
        db.rollback()
        db.expire_all()
        existing = db.get(models.SeatHold, hold_id)
        if existing and existing.status == "confirmed" and existing.booking_id:
            return _booking_detail(db, db.get(models.Booking, existing.booking_id))
        raise HTTPException(status_code=409, detail="This reservation was already processed")

    # Move every held seat to booked in the same transaction. This is the
    # authoritative guard against two people holding the same seat.
    booked = db.execute(
        update(models.ShowSeat)
        .where(models.ShowSeat.hold_id == hold.id, models.ShowSeat.status == "held")
        .values(status="booked", hold_id=None, version=models.ShowSeat.version + 1)
    )
    if booked.rowcount != len(rows):
        db.rollback()
        raise HTTPException(status_code=409, detail="Those seats were booked by someone else. Please choose again.")

    result = db.execute(
        update(models.Event)
        .where(models.Event.id == show.event_id, models.Event.seats_available >= len(rows))
        .values(seats_available=models.Event.seats_available - len(rows))
    )
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(status_code=409, detail="The event is no longer available")

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Those seats were booked by someone else. Please choose again.")
    db.refresh(booking)
    return _booking_detail(db, booking)


def recommend_seats(db: Session, show_id: int, tickets: int, tier: str | None = None, preference: str = "together") -> dict:
    release_expired_holds(db)
    if tickets < 1 or tickets > MAX_TICKETS_PER_HOLD:
        raise HTTPException(status_code=400, detail=f"Choose between 1 and {MAX_TICKETS_PER_HOLD} tickets")
    if preference not in {"best", "together", "view", "aisle", "budget", "accessible"}:
        raise HTTPException(status_code=400, detail="Unknown seat preference")
    if preference == "best":
        preference = "together"

    show = db.get(models.Show, show_id)
    if not show:
        raise HTTPException(status_code=404, detail="Show not found")

    all_rows = db.execute(
        select(models.ShowSeat, models.Seat, models.VenueSection)
        .join(models.Seat, models.Seat.id == models.ShowSeat.seat_id)
        .join(models.VenueSection, models.VenueSection.id == models.Seat.section_id)
        .where(models.ShowSeat.show_id == show_id)
        .order_by(models.VenueSection.sort_order, models.Seat.row_label, models.Seat.seat_number)
    ).all()

    # Aisle seats sit at the row edges and around the midpoint split used by the map.
    row_numbers: dict[tuple[int, str], list[int]] = {}
    for _, seat, section in all_rows:
        row_numbers.setdefault((section.id, seat.row_label), []).append(seat.seat_number)
    aisle_numbers: dict[tuple[int, str], set[int]] = {}
    for key, numbers in row_numbers.items():
        ordered = sorted(numbers)
        split = (len(ordered) + 1) // 2
        positions = {ordered[0], ordered[-1]}
        if split < len(ordered):
            positions.add(ordered[split - 1])
            positions.add(ordered[split])
        aisle_numbers[key] = positions

    rows = [row for row in all_rows if row[0].status == "available"]
    if preference == "accessible":
        rows = [row for row in rows if row[1].kind == "accessible"]
    if tier:
        rows = [row for row in rows if (row[1].price_tier or row[2].tier).upper() == tier.upper()]

    groups: dict[tuple[int, str], list] = {}
    for row in rows:
        _, seat, section = row
        groups.setdefault((section.id, seat.row_label), []).append(row)

    tier_weight = {"VIP": 300, "PREMIUM": 200, "REGULAR": 100, "ECONOMY": 70, "ACCESSIBLE": 60}
    candidates = []
    for (section_id, row_label), group in groups.items():
        aisle = aisle_numbers.get((section_id, row_label), set())
        run = []
        for row in group:
            if run and row[1].seat_number != run[-1][1].seat_number + 1:
                if len(run) >= tickets:
                    candidates.extend(_windows(run, tickets, tier_weight, preference, aisle))
                run = []
            run.append(row)
        if len(run) >= tickets:
            candidates.extend(_windows(run, tickets, tier_weight, preference, aisle))

    if not candidates:
        scope = "accessible " if preference == "accessible" else ""
        suffix = f" in {tier}" if tier else ""
        raise HTTPException(status_code=404, detail=f"No {tickets} consecutive {scope}seats are available{suffix}")

    best = max(candidates, key=lambda candidate: candidate["score"])
    section = best["section"]
    seat_tier = best["rows"][0][1].price_tier or section.tier
    labels = [_seat_label(item[2], item[1]) for item in best["rows"]]
    total_cents = sum(item[0].price_cents for item in best["rows"])
    avg_view = sum(item[1].view_score for item in best["rows"]) / tickets
    seat_word = "seat" if tickets == 1 else "seats"

    if preference == "view":
        reason = f"{tickets} {seat_word} with the strongest stage view in {section.name} — about {round(avg_view * 100)}% visibility."
    elif preference == "aisle":
        reason = f"{tickets} aisle {seat_word} in {section.name}, easy to reach without climbing over the row."
    elif preference == "budget":
        reason = f"The lowest total for {tickets} {seat_word} — ₹{total_cents / 100:,.0f} all-in in {section.name}."
    elif preference == "accessible":
        reason = f"{tickets} accessible {seat_word} in {section.name}, with step-free access."
    else:
        reason = f"{tickets} consecutive {seat_word} in {section.name} ({seat_tier}), close to the stage and centre."
    if best["orphan"]:
        reason += " This also avoids leaving a single orphan seat."

    return {
        "seat_ids": [item[0].id for item in best["rows"]],
        "labels": labels,
        "reason": reason,
        "total_cents": total_cents,
        "tier": seat_tier,
        "preference": preference,
    }


def _windows(run: list, tickets: int, tier_weight: dict[str, int], preference: str, aisle_numbers: set[int]) -> list[dict]:
    windows = []
    for index in range(0, len(run) - tickets + 1):
        window = run[index:index + tickets]
        section = window[0][2]
        tier = (window[0][1].price_tier or section.tier).upper()
        avg_x = sum(item[1].x for item in window) / tickets
        avg_y = sum(item[1].y for item in window) / tickets
        avg_view = sum(item[1].view_score for item in window) / tickets
        total_cents = sum(item[0].price_cents for item in window)
        aisle = any(item[1].seat_number in aisle_numbers for item in window)
        orphan = index == 1 or index + tickets == len(run) - 1
        if preference == "view":
            score = avg_view * 160 + tier_weight.get(tier, 80) * 0.05 - avg_y / 5 - abs(avg_x - 400) / 8 - (45 if orphan else 0)
        elif preference == "aisle":
            score = (260 if aisle else 0) + avg_view * 30 + tier_weight.get(tier, 80) * 0.15 - abs(avg_x - 400) / 10 - avg_y / 12 - (45 if orphan else 0)
        elif preference == "budget":
            score = -total_cents / 1000 + avg_view * 12 - abs(avg_x - 400) / 14 - (35 if orphan else 0)
        else:
            score = (
                tier_weight.get(tier, 80)
                + avg_view * 20
                - abs(avg_x - 400) / 5
                - avg_y / 10
                - (35 if orphan else 0)
            )
        windows.append({
            "rows": window,
            "section": section,
            "score": score,
            "orphan": orphan,
            "label": _seat_label(section, window[0][1]),
        })
    return windows


def release_booking_seats(db: Session, booking: models.Booking) -> bool:
    items = db.execute(
        select(models.BookingItem, models.Ticket)
        .outerjoin(models.Ticket, models.Ticket.booking_item_id == models.BookingItem.id)
        .where(models.BookingItem.booking_id == booking.id)
    ).all()
    if not items:
        return False
    for item, ticket in items:
        show_seat = db.get(models.ShowSeat, item.show_seat_id)
        if show_seat and show_seat.status == "booked":
            show_seat.status = "available"
            show_seat.hold_id = None
            show_seat.version += 1
        if ticket:
            ticket.status = "cancelled"
    return True


def lookup_ticket(db: Session, user: models.User, code: str) -> dict:
    ticket = db.scalar(select(models.Ticket).where(models.Ticket.code == code))
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    item = db.get(models.BookingItem, ticket.booking_item_id)
    booking = db.get(models.Booking, item.booking_id)
    if booking.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only view your own tickets")
    show_seat = db.get(models.ShowSeat, item.show_seat_id)
    show = db.get(models.Show, show_seat.show_id) if show_seat else None
    event = db.get(models.Event, booking.event_id)
    venue = db.get(models.Venue, show.venue_id) if show else None
    return {
        "code": ticket.code,
        "status": ticket.status,
        "event_name": event.name if event else "",
        "event_starts_at": show.starts_at if show else event.starts_at,
        "venue_name": venue.name if venue else (event.venue if event else ""),
        "seat_label": item.seat_label,
        "booking_id": booking.id,
        "user_name": booking.user.name if booking.user else "",
    }
