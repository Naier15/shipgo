from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseCRUD
from internal.models.order import Order


class OrderCRUD(BaseCRUD[Order]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Order)

    async def get_by_supplier_id(self, supplier_id: int) -> list[Order]:
        result = await self.session.execute(
            select(Order).where(Order.supplier_id == supplier_id)
        )
        return list(result.scalars().all())
