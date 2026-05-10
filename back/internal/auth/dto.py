from pydantic import BaseModel


class UserC(BaseModel):
    surname: str | None = None
    name: str
    middle_name: str | None = None
    phone: str | None = None
    email: str | None = None
    password: str

class SessionC(BaseModel):
    email: str | None = None
    phone: str | None = None
    password: str
    turnstile_token: str | None = None

class SessionR(BaseModel):
    access_token: str
    expired_at: int
    token_type: str = "bearer"


class SessionInternalR(SessionR):
    refresh_token: str

class SessionU(BaseModel):
    refresh_token: str