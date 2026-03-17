import logging

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.order import Order as OrderAdapter
from internal.dto.orders import OrderOutput


logger = logging.getLogger(__name__)


async def get_orders(session: AsyncSession, skip: int = 0, limit: int = 10) -> list[OrderOutput]:
    repo = OrderAdapter(session)
    orders = await repo.get_many_with_relations(skip=skip, limit=limit)
    return [OrderOutput.model_validate(o) for o in orders]


async def get_order(order_id: int, session: AsyncSession) -> OrderOutput:
    repo = OrderAdapter(session)
    order = await repo.get_with_relations(order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return OrderOutput.model_validate(order)
