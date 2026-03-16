import logging

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.database import get_session
from internal.dto.categories import CategoryOutput
from internal.services.categories import get_categories, get_category


logger = logging.getLogger(__name__)

router_v1 = APIRouter(prefix="/v1/categories", tags=["Categories"])


@router_v1.get("", response_model=list[CategoryOutput])
async def get_categories_(
    skip: int = 0,
    limit: int = 10,
    session: AsyncSession = Depends(get_session),
) -> list[CategoryOutput]:
    return await get_categories(session, skip=skip, limit=limit)


@router_v1.get("/{category_id}", response_model=CategoryOutput)
async def get_category_(
    category_id: int,
    session: AsyncSession = Depends(get_session),
) -> CategoryOutput:
    return await get_category(category_id, session)
