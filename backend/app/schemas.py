from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_serializer

from .timeutils import as_utc

class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    model_config = ConfigDict(from_attributes=True)

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class EventInput(BaseModel):
    event_code: str = Field(min_length=2, max_length=40)
    name: str = Field(min_length=2, max_length=160)
    venue: str = Field(min_length=2, max_length=160)
    category: str = Field(min_length=2, max_length=60)
    starts_at: datetime
    ticket_price: float = Field(ge=0)
    seats_available: int = Field(ge=0)

class EventOut(EventInput):
    id: int
    reserved_seating: bool = False
    model_config = ConfigDict(from_attributes=True)

    @field_serializer("starts_at")
    def serialize_starts_at(self, value: datetime) -> datetime:
        return as_utc(value)  # type: ignore[return-value]

class TicketInput(BaseModel):
    tickets: int = Field(ge=1)

class SeatsInput(BaseModel):
    seats: int = Field(ge=1)

class BookingOut(BaseModel):
    id: int
    event_id: int
    event_name: str | None = None
    event_starts_at: datetime | None = None
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    model_config = ConfigDict(from_attributes=True)

    @field_serializer("event_starts_at", "booked_at")
    def serialize_times(self, value: datetime | None) -> datetime | None:
        return as_utc(value)

class SectionOut(BaseModel):
    id: int
    name: str
    code: str
    tier: str
    color: str
    sort_order: int
    x: int
    y: int
    model_config = ConfigDict(from_attributes=True)


class SeatOut(BaseModel):
    id: int
    show_seat_id: int
    section_id: int
    section_name: str
    section_code: str
    tier: str
    row_label: str
    seat_number: int
    x: int
    y: int
    kind: str
    view_score: float
    price_cents: int
    status: str
    seat_label: str


class ShowOut(BaseModel):
    id: int
    event_id: int
    venue_id: int
    venue_name: str
    venue_address: str = ""
    starts_at: datetime
    doors_at: datetime | None = None
    booking_mode: str
    capacity: int
    status: str
    available_seats: int
    min_price_cents: int = 0
    max_price_cents: int = 0

    @field_serializer("starts_at", "doors_at")
    def serialize_times(self, value: datetime | None) -> datetime | None:
        return as_utc(value)


class SeatMapOut(BaseModel):
    show: ShowOut
    sections: list[SectionOut]
    seats: list[SeatOut]
    stage_label: str = "STAGE"
    layout_key: str = "theatre"
    hold_minutes: int = 10
    max_tickets: int = 10


class HoldCreate(BaseModel):
    seat_ids: list[int] = Field(min_length=1, max_length=10)


class ShowCreate(BaseModel):
    venue_name: str = Field(min_length=2, max_length=160)
    starts_at: datetime
    doors_at: datetime | None = None
    layout_key: str = "theatre"
    address: str = Field(default="", max_length=255)
    capacity: int | None = Field(default=None, ge=1, le=100000)


class HoldSeatOut(BaseModel):
    show_seat_id: int
    seat_id: int
    seat_label: str
    section_name: str
    tier: str
    row_label: str
    seat_number: int
    price_cents: int


class HoldOut(BaseModel):
    id: int
    show_id: int
    status: str
    expires_at: datetime
    total_cents: int
    seats: list[HoldSeatOut]
    booking_id: int | None = None

    @field_serializer("expires_at")
    def serialize_expiry(self, value: datetime) -> datetime:
        return as_utc(value)  # type: ignore[return-value]


class RecommendationOut(BaseModel):
    seat_ids: list[int]
    labels: list[str]
    reason: str
    total_cents: int
    tier: str
    preference: str = "together"


class BookingItemOut(BaseModel):
    seat_label: str
    price_cents: int
    ticket_code: str


class BookingDetailOut(BookingOut):
    reference: str
    venue_name: str | None = None
    show_starts_at: datetime | None = None
    payment_reference: str | None = None
    payment_status: str | None = None
    items: list[BookingItemOut] = Field(default_factory=list)

    @field_serializer("show_starts_at")
    def serialize_show_start(self, value: datetime | None) -> datetime | None:
        return as_utc(value)


class TicketOut(BaseModel):
    code: str
    status: str
    event_name: str
    event_starts_at: datetime
    venue_name: str
    seat_label: str | None = None
    booking_id: int
    user_name: str

    @field_serializer("event_starts_at")
    def serialize_event_start(self, value: datetime) -> datetime:
        return as_utc(value)  # type: ignore[return-value]
