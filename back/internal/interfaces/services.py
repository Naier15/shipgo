from typing import Protocol, override

from .base import ICRUD
from .suppliers import ISupplier


class IService(Protocol):
    id: int
    title: str
    description: str | None
    category_id: int
    supplier: ISupplier

class IServiceRepository(ICRUD[IService], Protocol):
    @override
    async def get_some(
        self,
        skip: int = 0,
        limit: int = 10,
        category_ids: list[int] | None = None,
        supplier_id: int | None = None,
        user_id: int | None = None,
    ) -> list[IService]: ...
    async def get_with_relations(self, service_id: int) -> IService | None: ...

class ISearchable(Protocol):
    async def index(self, service_id: int, title: str, description: str | None) -> None: ...
    async def delete(self, service_id: int) -> None: ...
    async def search(self, q: str, skip: int, limit: int) -> list[int]: ...
