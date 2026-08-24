from .base import BaseTable


class UserR(BaseTable):
    id: int
    surname: str | None = None
    name: str
    middle_name: str | None = None
    email: str | None = None
    phone: str | None = None
    admin: bool = False


class PasswordU(BaseTable):
    current_password: str
    new_password: str
    new_password_confirm: str
