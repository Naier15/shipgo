import logging

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from pkg.postgres import get_session
from internal.dto.services import CategoryR
from internal.usecases.categories import get_categories, get_category


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/categories", 
    tags=["Categories"]
)

@router_v1.get("", response_model=list[CategoryR])
async def get_categories_(
    session: AsyncSession = Depends(get_session)
) -> list[CategoryR]:
    return await get_categories(session)


@router_v1.get("/{category_id}", response_model=CategoryR)
async def get_category_(
    category_id: int,
    session: AsyncSession = Depends(get_session),
) -> CategoryR:
    return await get_category(category_id, session)
