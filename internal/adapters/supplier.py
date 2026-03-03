from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseCRUD
from internal.models.supplier import Supplier


class SupplierCRUD(BaseCRUD[Supplier]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Supplier)

    async def get_by_title(self, title: str) -> Supplier | None:
        result = await self.session.execute(select(Supplier).where(Supplier.title == title))
        return result.scalar_one_or_none()
