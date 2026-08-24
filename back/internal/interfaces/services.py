from __future__ import annotations
from typing import Protocol

class SupplierViewInterface(Protocol):
    user_id: int | None


class ServiceEntityInterface(Protocol):
    id: int
    title: str
    description: str | None
    category_id: int
    supplier: SupplierViewInterface


class ServiceRepoInterface(Protocol):
    async def get_some(
        self,
        skip: int = 0,
        limit: int = 10,
        category_ids: list[int] | None = None,
        supplier_id: int | None = None,
        user_id: int | None = None,
    ) -> list[ServiceEntityInterface]: ...
    async def get_with_relations(self, service_id: int) -> ServiceEntityInterface | None: ...
    async def get(self, id: int) -> ServiceEntityInterface | None: ...
    async def create(self, **kwargs) -> ServiceEntityInterface: ...
    async def update(self, id: int, **kwargs) -> ServiceEntityInterface: ...
    async def delete(self, id: int) -> bool: ...


class SearchInterface(Protocol):
    async def index_service(self, service_id: int, title: str, description: str | None) -> None: ...
    async def delete_service(self, service_id: int) -> None: ...
    async def search_services(self, q: str, skip: int, limit: int) -> list[int]: ...
