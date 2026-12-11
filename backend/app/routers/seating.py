from fastapi import APIRouter, Depends, Header, Query
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..dependencies import admin_user, current_user
from ..services import seating, venues

router = APIRouter(prefix="/api", tags=["Seating"])


@router.get("/events/{event_id}/shows", response_model=list[schemas.ShowOut])
def shows(event_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.list_shows(db, event_id)


@router.post("/events/{event_id}/shows", response_model=schemas.ShowOut, status_code=201)
def create_show(event_id: int, payload: schemas.ShowCreate,
                db: Session = Depends(get_db), user: models.User = Depends(admin_user)):
    event = db.get(models.Event, event_id)
    show = venues.create_reserved_show(
        db,
        event,
        venue_name=payload.venue_name,
        starts_at=payload.starts_at,
        doors_at=payload.doors_at,
        layout_key=payload.layout_key,
        address=payload.address,
        capacity=payload.capacity,
    )
    return seating._show_out(db, show)


@router.get("/shows/{show_id}/seatmap", response_model=schemas.SeatMapOut)
def seatmap(show_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.get_seatmap(db, show_id)


@router.get("/shows/{show_id}/recommendations", response_model=schemas.RecommendationOut)
def recommendations(show_id: int, tickets: int = Query(ge=1), tier: str | None = None,
                    preference: str = Query("together"),
                    db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.recommend_seats(db, show_id, tickets, tier, preference)


@router.post("/shows/{show_id}/holds", response_model=schemas.HoldOut, status_code=201)
def create_hold(show_id: int, payload: schemas.HoldCreate,
                idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
                db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.create_hold(db, user, show_id, payload.seat_ids, idempotency_key)


@router.get("/holds/{hold_id}", response_model=schemas.HoldOut)
def get_hold(hold_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.get_hold(db, user, hold_id)


@router.delete("/holds/{hold_id}", response_model=schemas.HoldOut)
def release_hold(hold_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.release_hold(db, user, hold_id)


@router.post("/holds/{hold_id}/confirm", response_model=schemas.BookingDetailOut)
def confirm_hold(hold_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.confirm_hold(db, user, hold_id)


@router.get("/bookings/{booking_id}", response_model=schemas.BookingDetailOut)
def booking_detail(booking_id: int, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.get_booking_detail(db, user, booking_id)


@router.get("/tickets/{code}", response_model=schemas.TicketOut)
def ticket(code: str, db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    return seating.lookup_ticket(db, user, code)
