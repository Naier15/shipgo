import logging

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.database import get_session
from internal.dto.orders import OrderOutput
from internal.usecases.orders import get_order, get_orders


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/orders", 
    tags=["Orders"]
)


@router_v1.get("", response_model=list[OrderOutput])
async def get_orders_(
    skip: int = 0,
    limit: int = 10,
    session: AsyncSession = Depends(get_session),
) -> list[OrderOutput]:
    return await get_orders(session, skip=skip, limit=limit)


@router_v1.get("/{order_id}", response_model=OrderOutput)
async def get_order_(
    order_id: int,
    session: AsyncSession = Depends(get_session),
) -> OrderOutput:
    return await get_order(order_id, session)
