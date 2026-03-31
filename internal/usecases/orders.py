import logging

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.order import Order as OrderAdapter
from internal.dto.orders import OrderCreate, OrderOutput, OrderUpdate


logger = logging.getLogger(__name__)


async def get_orders(session: AsyncSession, skip: int = 0, limit: int = 10) -> list[OrderOutput]:
    repo = OrderAdapter(session)
    orders = await repo.get_some(skip=skip, limit=limit)
    return [OrderOutput.model_validate(o) for o in orders]


async def get_order(order_id: int, session: AsyncSession) -> OrderOutput:
    repo = OrderAdapter(session)
    order = await repo.get_with_relations(order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return OrderOutput.model_validate(order)


async def create_order(payload: OrderCreate, session: AsyncSession) -> int:
    repo = OrderAdapter(session)
    order = await repo.create(**payload.model_dump())
    await session.commit()
    return order.id


async def update_order(order_id: int, payload: OrderUpdate, session: AsyncSession) -> int:
    repo = OrderAdapter(session)
    order = await repo.update(order_id, **payload.model_dump(exclude_unset=True))
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )
    await session.commit()
    return order.id