from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .base import BaseRepository
from internal.models import Supplier


class SupplierRepository(BaseRepository[Supplier]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Supplier)

    async def get_by_title(self, title: str) -> Supplier | None:
        result = await self.session.execute(
            select(Supplier).where(Supplier.title == title)
        )
        return result.scalar_one_or_none()

    async def get_by_user_id(self, user_id: int) -> Supplier | None:
        result = await self.session.execute(
            select(Supplier)
            .where(Supplier.user_id == user_id)
            .order_by(Supplier.id.asc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def list_titles(self) -> list[Supplier]:
        result = await self.session.execute(
            select(Supplier)
            .where(Supplier.title != "")
            .order_by(Supplier.title.asc(), Supplier.id.asc())
        )
        return list(result.scalars().all())
