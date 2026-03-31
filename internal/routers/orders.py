import logging

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from pkg.postgres import get_session
from internal.dto.orders import OrderCreate, OrderOutput, OrderUpdate
from internal.usecases.orders import create_order, get_order, get_orders, update_order


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/orders", 
    tags=["Orders"]
)


@router_v1.get("", response_model=list[OrderOutput], status_code=status.HTTP_200_OK)
async def get_orders_(
    skip: int = 0,
    limit: int = 10,
    session: AsyncSession = Depends(get_session),
) -> list[OrderOutput]:
    return await get_orders(session, skip=skip, limit=limit)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_order_(
    order: OrderCreate,
    session: AsyncSession = Depends(get_session),
) -> int:
    return await create_order(order, session)


@router_v1.put("", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_order_(
    order_id: int,
    order: OrderUpdate,
    session: AsyncSession = Depends(get_session),
) -> int:
    return await update_order(order_id, order, session)


@router_v1.get("/{order_id}", response_model=OrderOutput, status_code=status.HTTP_200_OK)
async def get_order_(
    order_id: int,
    session: AsyncSession = Depends(get_session),
) -> OrderOutput:
    return await get_order(order_id, session)