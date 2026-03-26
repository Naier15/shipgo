from datetime import date
from pydantic import BaseModel


class SignupInput(BaseModel):
    surname: str | None = None
    name: str
    middle_name: str | None = None
    phone: str | None = None
    email: str | None = None
    password: str


class SignupOutput(BaseModel):
    id: int


class SigninInput(BaseModel):
    email: str | None = None
    phone: str | None = None
    password: str


class RefreshInput(BaseModel):
    refresh_token: str


class SigninOutput(BaseModel):
    access_token: str
    refresh_token: str
    expired_at: int
    token_type: str = "bearer"