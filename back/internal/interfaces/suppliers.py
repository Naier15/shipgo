from typing import Protocol


class SupplierEntityInterface(Protocol):
    id: int
    created_by_user_id: int | None


class SupplierRepoInterface(Protocol):
    async def get(self, id: int) -> SupplierEntityInterface | None: ...
    async def create(self, **kwargs) -> SupplierEntityInterface: ...
    async def update(self, id: int, **kwargs) -> SupplierEntityInterface: ...
