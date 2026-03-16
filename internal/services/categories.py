import logging

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.category import Category as CategoryAdapter
from internal.dto.categories import CategoryOutput


logger = logging.getLogger(__name__)


async def get_categories(session: AsyncSession, skip: int = 0, limit: int = 10) -> list[CategoryOutput]:
    repo = CategoryAdapter(session)
    categories = await repo.get_some(skip=skip, limit=limit)
    return [CategoryOutput.model_validate(c) for c in categories]


async def get_category(category_id: int, session: AsyncSession) -> CategoryOutput:
    repo = CategoryAdapter(session)
    category = await repo.get(category_id)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    return CategoryOutput.model_validate(category)
