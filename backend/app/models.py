from datetime import datetime, timezone
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base
def utcnow():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="user")
    bookings = relationship("Booking", back_populates="user")

class Event(Base):
    __tablename__ = "events"
    __table_args__ = (UniqueConstraint("event_code", name="uq_event_code"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    event_code: Mapped[str] = mapped_column(String(40), index=True)
    name: Mapped[str] = mapped_column(String(160))
    venue: Mapped[str] = mapped_column(String(160))
    category: Mapped[str] = mapped_column(String(60))
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    ticket_price: Mapped[float] = mapped_column(Float)
    seats_available: Mapped[int] = mapped_column(Integer)
    bookings = relationship("Booking", back_populates="event")
    shows = relationship("Show", back_populates="event", cascade="all, delete-orphan")

    @property
    def reserved_seating(self) -> bool:
        return any(show.booking_mode == "reserved" for show in self.shows)

class Booking(Base):
    __tablename__ = "bookings"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"))
    tickets: Mapped[int] = mapped_column(Integer)
    total_price: Mapped[float] = mapped_column(Float)
    booked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    status: Mapped[str] = mapped_column(String(20), default="confirmed")
    user = relationship("User", back_populates="bookings")
    event = relationship("Event", back_populates="bookings")

    @property
    def event_name(self) -> str | None:
        return self.event.name if self.event else None

    @property
    def event_starts_at(self) -> datetime | None:
        return self.event.starts_at if self.event else None

    items = relationship("BookingItem", back_populates="booking", cascade="all, delete-orphan")


class Venue(Base):
    __tablename__ = "venues"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    address: Mapped[str] = mapped_column(String(255), default="")
    layout_key: Mapped[str] = mapped_column(String(80), default="grand-hall")
    sections = relationship("VenueSection", back_populates="venue", cascade="all, delete-orphan")
    shows = relationship("Show", back_populates="venue")


class VenueSection(Base):
    __tablename__ = "venue_sections"
    __table_args__ = (UniqueConstraint("venue_id", "code", name="uq_section_code"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    venue_id: Mapped[int] = mapped_column(ForeignKey("venues.id"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    code: Mapped[str] = mapped_column(String(20))
    tier: Mapped[str] = mapped_column(String(20), default="REGULAR")
    color: Mapped[str] = mapped_column(String(20), default="#d8ff6a")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    x: Mapped[int] = mapped_column(Integer, default=0)
    y: Mapped[int] = mapped_column(Integer, default=0)
    venue = relationship("Venue", back_populates="sections")
    seats = relationship("Seat", back_populates="section", cascade="all, delete-orphan")


class Seat(Base):
    __tablename__ = "seats"
    __table_args__ = (UniqueConstraint("section_id", "row_label", "seat_number", name="uq_seat_position"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    section_id: Mapped[int] = mapped_column(ForeignKey("venue_sections.id"), index=True)
    row_label: Mapped[str] = mapped_column(String(10))
    seat_number: Mapped[int] = mapped_column(Integer)
    x: Mapped[int] = mapped_column(Integer, default=0)
    y: Mapped[int] = mapped_column(Integer, default=0)
    kind: Mapped[str] = mapped_column(String(20), default="seat")
    view_score: Mapped[float] = mapped_column(Float, default=0)
    price_tier: Mapped[str] = mapped_column(String(20), default="REGULAR")
    price_multiplier: Mapped[float] = mapped_column(Float, default=1.0)
    section = relationship("VenueSection", back_populates="seats")


class Show(Base):
    __tablename__ = "shows"
    __table_args__ = (UniqueConstraint("event_id", "venue_id", "starts_at", name="uq_show_slot"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"), index=True)
    venue_id: Mapped[int] = mapped_column(ForeignKey("venues.id"), index=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    doors_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    booking_mode: Mapped[str] = mapped_column(String(20), default="reserved")
    capacity: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(20), default="scheduled")
    event = relationship("Event", back_populates="shows")
    venue = relationship("Venue", back_populates="shows")
    show_seats = relationship("ShowSeat", back_populates="show", cascade="all, delete-orphan")
    holds = relationship("SeatHold", back_populates="show")


class ShowSeat(Base):
    __tablename__ = "show_seats"
    __table_args__ = (UniqueConstraint("show_id", "seat_id", name="uq_show_seat"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    show_id: Mapped[int] = mapped_column(ForeignKey("shows.id"), index=True)
    seat_id: Mapped[int] = mapped_column(ForeignKey("seats.id"), index=True)
    price_cents: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="available", index=True)
    hold_id: Mapped[int | None] = mapped_column(ForeignKey("seat_holds.id"), nullable=True, index=True)
    version: Mapped[int] = mapped_column(Integer, default=0)
    show = relationship("Show", back_populates="show_seats")
    seat = relationship("Seat")
    hold = relationship("SeatHold", back_populates="seats")


class SeatHold(Base):
    __tablename__ = "seat_holds"
    __table_args__ = (UniqueConstraint("user_id", "idempotency_key", name="uq_hold_idempotency"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    show_id: Mapped[int] = mapped_column(ForeignKey("shows.id"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="active", index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    total_cents: Mapped[int] = mapped_column(Integer, default=0)
    booking_id: Mapped[int | None] = mapped_column(ForeignKey("bookings.id"), nullable=True)
    idempotency_key: Mapped[str | None] = mapped_column(String(80), nullable=True)
    show = relationship("Show", back_populates="holds")
    items = relationship("SeatHoldItem", back_populates="hold", cascade="all, delete-orphan")
    seats = relationship("ShowSeat", back_populates="hold")


class SeatHoldItem(Base):
    __tablename__ = "seat_hold_items"
    __table_args__ = (UniqueConstraint("hold_id", "show_seat_id", name="uq_hold_seat"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    hold_id: Mapped[int] = mapped_column(ForeignKey("seat_holds.id"), index=True)
    show_seat_id: Mapped[int] = mapped_column(ForeignKey("show_seats.id"), index=True)
    price_cents: Mapped[int] = mapped_column(Integer)
    hold = relationship("SeatHold", back_populates="items")
    show_seat = relationship("ShowSeat")


class BookingItem(Base):
    __tablename__ = "booking_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id"), index=True)
    show_seat_id: Mapped[int] = mapped_column(ForeignKey("show_seats.id"), index=True)
    seat_label: Mapped[str] = mapped_column(String(40))
    price_cents: Mapped[int] = mapped_column(Integer)
    ticket_code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    booking = relationship("Booking", back_populates="items")
    show_seat = relationship("ShowSeat")
    ticket = relationship("Ticket", back_populates="booking_item", uselist=False, cascade="all, delete-orphan")


class Ticket(Base):
    __tablename__ = "tickets"
    id: Mapped[int] = mapped_column(primary_key=True)
    booking_item_id: Mapped[int] = mapped_column(ForeignKey("booking_items.id"), unique=True, index=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(20), default="valid")
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    booking_item = relationship("BookingItem", back_populates="ticket")


class Payment(Base):
    __tablename__ = "payments"
    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id"), index=True)
    provider: Mapped[str] = mapped_column(String(40), default="simulated")
    status: Mapped[str] = mapped_column(String(20), default="succeeded")
    amount_cents: Mapped[int] = mapped_column(Integer)
    reference: Mapped[str] = mapped_column(String(80), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
