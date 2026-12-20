from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseRepository
from internal.models.supplier import Supplier as SupplierModel


class Supplier(BaseRepository[SupplierModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, SupplierModel)

    async def get_by_title(self, title: str) -> SupplierModel | None:
        result = await self.session.execute(
            select(SupplierModel).where(SupplierModel.title == title)
        )
        return result.scalar_one_or_none()

    async def get_by_user_id(self, user_id: int) -> SupplierModel | None:
        result = await self.session.execute(
            select(SupplierModel)
            .where(SupplierModel.user_id == user_id)
            .order_by(SupplierModel.id.asc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def list_titles(self) -> list[SupplierModel]:
        result = await self.session.execute(
            select(SupplierModel)
            .where(SupplierModel.title != "")
            .order_by(SupplierModel.title.asc(), SupplierModel.id.asc())
        )
        return list(result.scalars().all())
