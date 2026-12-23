import logging

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.app import DIContainer as di
from internal.interfaces import ICategoryRepository
from pkg.postgres import get_session
from internal.dto.category import CategoryCU, CategoryR
from internal.middleware.auth import require_access_token
from internal.usecases.categories import (
    create_category,
    get_categories,
    get_category,
    update_category,
)


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/categories", 
    tags=["Categories"]
)

@router_v1.get("", response_model=list[CategoryR])
async def get_categories_(
    repo: ICategoryRepository = Depends(di.get_category_repo)
) -> list[CategoryR]:
    categories = await get_categories(repo)
    return [CategoryR.model_validate(c) for c in categories]


@router_v1.get("/{category_id}", response_model=CategoryR)
async def get_category_(
    category_id: int,
    repo: ICategoryRepository = Depends(di.get_category_repo),
) -> CategoryR:
    return await get_category(category_id, repo)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_category_(
    payload: CategoryCU,
    repo: ICategoryRepository = Depends(di.get_category_repo),
    session: AsyncSession = Depends(get_session),
    _: dict = Depends(require_access_token),
) -> CategoryR:
    return await create_category(payload, repo, session)


@router_v1.put("/{category_id}", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_category_(
    category_id: int,
    payload: CategoryCU,
    repo: ICategoryRepository = Depends(di.get_category_repo),
    session: AsyncSession = Depends(get_session),
    _: dict = Depends(require_access_token),
) -> int:
    return await update_category(category_id, payload, repo, session)