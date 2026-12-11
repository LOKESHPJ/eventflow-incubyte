from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..dependencies import current_user

router = APIRouter(prefix="/api", tags=["Bookings"])


def as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


@router.post("/events/{event_id}/book", response_model=schemas.BookingOut, status_code=201)
def book(event_id: int, payload: schemas.TicketInput, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    now = datetime.now(timezone.utc)
    # Conditional UPDATE prevents overselling when concurrent requests compete for the last seats.
    event = db.get(models.Event, event_id)
    if not event: raise HTTPException(status_code=404, detail="Event not found")
    if as_utc(event.starts_at) <= now: raise HTTPException(status_code=400, detail="Past events cannot be booked")
    result = db.execute(update(models.Event).where(models.Event.id == event_id, models.Event.seats_available >= payload.tickets)
                        .values(seats_available=models.Event.seats_available - payload.tickets))
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(status_code=409, detail="Not enough seats available")
    booking = models.Booking(user_id=user.id, event_id=event_id, tickets=payload.tickets,
                             total_price=event.ticket_price * payload.tickets, status="confirmed")
    db.add(booking); db.commit(); db.refresh(booking)
    return booking


@router.get("/bookings/me", response_model=list[schemas.BookingOut])
def my_bookings(db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return list(db.scalars(select(models.Booking).where(models.Booking.user_id == user.id).order_by(models.Booking.booked_at.desc())))


@router.post("/bookings/{booking_id}/cancel", response_model=schemas.BookingOut)
def cancel_booking(booking_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    booking = db.get(models.Booking, booking_id)
    if not booking: raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != user.id: raise HTTPException(status_code=403, detail="You can only cancel your own booking")
    if booking.status == "cancelled": raise HTTPException(status_code=409, detail="Booking is already cancelled")
    event = db.get(models.Event, booking.event_id)
    if as_utc(event.starts_at) <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Bookings cannot be cancelled after the event starts")
    booking.status = "cancelled"
    event.seats_available += booking.tickets
    db.commit(); db.refresh(booking)
    return booking
