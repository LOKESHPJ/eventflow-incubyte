from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from .. import models
from ..database import get_db
from ..dependencies import admin_user

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/overview")
def overview(db: Session = Depends(get_db), user: models.User = Depends(admin_user)):
    """Admin control-room snapshot: inventory, bookings and payment activity."""
    events = db.scalar(select(func.count()).select_from(models.Event)) or 0
    shows = db.scalar(select(func.count()).select_from(models.Show)) or 0
    bookings = db.scalar(select(func.count()).select_from(models.Booking)) or 0
    confirmed = db.scalar(
        select(func.count()).select_from(models.Booking).where(models.Booking.status == "confirmed")
    ) or 0
    seats_sold = db.scalar(
        select(func.coalesce(func.sum(models.Booking.tickets), 0))
        .where(models.Booking.status == "confirmed")
    ) or 0
    revenue_cents = db.scalar(
        select(func.coalesce(func.sum(models.Payment.amount_cents), 0))
        .where(models.Payment.status == "succeeded")
    ) or 0
    active_holds = db.scalar(
        select(func.count()).select_from(models.SeatHold).where(models.SeatHold.status == "active")
    ) or 0

    recent = db.scalars(
        select(models.Booking)
        .options(joinedload(models.Booking.user), joinedload(models.Booking.event))
        .order_by(models.Booking.booked_at.desc())
        .limit(12)
    ).all()
    payments = db.scalars(select(models.Payment).order_by(models.Payment.id.desc()).limit(12)).all()

    payment_rows = []
    for payment in payments:
        booking = db.get(models.Booking, payment.booking_id)
        event = db.get(models.Event, booking.event_id) if booking else None
        payer = db.get(models.User, booking.user_id) if booking else None
        payment_rows.append({
            "reference": payment.reference,
            "amount_cents": payment.amount_cents,
            "status": payment.status,
            "provider": payment.provider,
            "created_at": payment.created_at,
            "event_name": event.name if event else "Unknown event",
            "user_email": payer.email if payer else "Unknown user",
            "booking_id": payment.booking_id,
        })

    return {
        "stats": {
            "events": events,
            "shows": shows,
            "bookings": bookings,
            "confirmed_bookings": confirmed,
            "seats_sold": int(seats_sold),
            "revenue_cents": int(revenue_cents),
            "active_holds": int(active_holds),
        },
        "recent_bookings": [
            {
                "id": booking.id,
                "event_name": booking.event_name,
                "user_name": booking.user.name if booking.user else "Unknown user",
                "user_email": booking.user.email if booking.user else "",
                "tickets": booking.tickets,
                "total_price": booking.total_price,
                "status": booking.status,
                "booked_at": booking.booked_at,
            }
            for booking in recent
        ],
        "payments": payment_rows,
    }
