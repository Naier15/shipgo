import logging

from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.category import Category as CategoryAdapter
from internal.dto.category import CategoryCU, CategoryR
from internal.core.errors import NotFoundError


logger = logging.getLogger(__name__)


async def get_categories(session: AsyncSession) -> list[CategoryR]:
    repo = CategoryAdapter(session)
    categories = await repo.get_all()
    return [CategoryR.model_validate(c) for c in categories]


async def get_category(category_id: int, session: AsyncSession) -> CategoryR:
    repo = CategoryAdapter(session)
    category = await repo.get(category_id)
    if category is None:
        raise NotFoundError("Category not found")
    return CategoryR.model_validate(category)


async def create_category(payload: CategoryCU, session: AsyncSession) -> int:
    repo = CategoryAdapter(session)
    category = await repo.create(**payload.model_dump())
    await session.commit()
    return category.id


async def update_category(category_id: int, payload: CategoryCU, session: AsyncSession) -> int:
    repo = CategoryAdapter(session)
    category = await repo.update(category_id, **payload.model_dump(exclude_unset=True))
    if category is None:
        raise NotFoundError("Category not found")
    await session.commit()
    return category.id
