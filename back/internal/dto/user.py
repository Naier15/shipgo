from .base import BaseTable


class UserR(BaseTable):
    id: int
    surname: str | None = None
    name: str
    middle_name: str | None = None
    email: str | None = None
    phone: str | None = None
