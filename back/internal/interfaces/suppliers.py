from typing import Protocol

from .base import ICRUD


class ISupplier(Protocol):
    id: int
    user_id: int | None
    title: str

class ISupplierRepository(ICRUD[ISupplier], Protocol):
    async def get_by_user_id(self, user_id: int) -> ISupplier | None: ...
    async def list_titles(self) -> list[ISupplier]: ...