from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from internal.adapters.base import BaseCRUD
from internal.models.order import Order as OrderModel


class Order(BaseCRUD[OrderModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, OrderModel)

    async def get_with_relations(self, order_id: int) -> OrderModel | None:
        result = await self.session.execute(
            select(OrderModel)
            .options(selectinload(OrderModel.supplier), selectinload(OrderModel.category))
            .where(OrderModel.id == order_id)
        )
        return result.scalar_one_or_none()

    async def get_some(self, skip: int = 0, limit: int = 10) -> list[OrderModel]:
        result = await self.session.execute(
            select(OrderModel)
            .options(
                selectinload(OrderModel.supplier), 
                selectinload(OrderModel.category),
                selectinload(OrderModel.documents)
            )
            .offset(skip)
            .limit(limit)
            .order_by(-OrderModel.id)
        )
        return list(result.scalars().all())

    async def get_by_supplier(self, supplier_id: int) -> list[OrderModel]:
        result = await self.session.execute(
            select(OrderModel).where(OrderModel.supplier_id == supplier_id)
        )
        return list(result.scalars().all())
