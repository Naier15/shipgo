from typing import Protocol

from .base import ICRUD


class IUser(Protocol):
    id: int
    email: str | None
    password: str | None
    admin: bool

class IUserRepository(ICRUD[IUser], Protocol):
    async def get_by_email(self, email: str) -> IUser | None: ...
    async def get_by_phone(self, phone: str) -> IUser | None: ...