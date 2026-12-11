from datetime import datetime, timezone
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_serializer

def as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)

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
