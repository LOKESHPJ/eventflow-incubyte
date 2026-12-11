from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..dependencies import admin_user, current_user

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.get("", response_model=list[schemas.EventOut])
def list_events(db: Session = Depends(get_db), user: models.User = Depends(current_user)):
    now = datetime.now(timezone.utc)
    return list(db.scalars(select(models.Event).where(models.Event.starts_at > now).order_by(models.Event.starts_at)))


@router.post("", response_model=schemas.EventOut, status_code=201)
def create_event(payload: schemas.EventInput, db: Session = Depends(get_db), admin: models.User = Depends(admin_user)):
    event = models.Event(**payload.model_dump())
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Event code already exists")
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=schemas.EventOut)
def update_event(event_id: int, payload: schemas.EventInput, db: Session = Depends(get_db), admin: models.User = Depends(admin_user)):
    event = db.get(models.Event, event_id)
    if not event: raise HTTPException(status_code=404, detail="Event not found")
    for key, value in payload.model_dump().items(): setattr(event, key, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Event code already exists")
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db), admin: models.User = Depends(admin_user)):
    event = db.get(models.Event, event_id)
    if not event: raise HTTPException(status_code=404, detail="Event not found")
    if db.scalar(select(models.Booking.id).where(models.Booking.event_id == event_id).limit(1)):
        raise HTTPException(status_code=409, detail="Cannot delete an event with booking history")
    db.delete(event); db.commit()
    return None


@router.post("/{event_id}/add-seats", response_model=schemas.EventOut)
def add_seats(event_id: int, payload: schemas.SeatsInput, db: Session = Depends(get_db), admin: models.User = Depends(admin_user)):
    event = db.get(models.Event, event_id)
    if not event: raise HTTPException(status_code=404, detail="Event not found")
    event.seats_available += payload.seats
    db.commit(); db.refresh(event)
    return event
