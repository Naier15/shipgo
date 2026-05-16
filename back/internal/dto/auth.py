from .base import BaseTable


class UserC(BaseTable):
    surname: str | None = None
    name: str
    middle_name: str | None = None
    phone: str | None = None
    email: str | None = None
    password: str


class SessionC(BaseTable):
    email: str | None = None
    phone: str | None = None
    password: str
    turnstile_token: str | None = None


class CsrfR(BaseTable):
    csrf_token: str


class SessionR(BaseTable):
    access_token: str
    expired_at: int
    token_type: str = "bearer"
    csrf_token: str | None = None


class SessionInternalR(SessionR):
    refresh_token: str


class SessionU(BaseTable):
    refresh_token: str
