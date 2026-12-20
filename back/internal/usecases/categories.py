import logging

from internal.interfaces import ICategoryRepository, ITransactional
from internal.core.errors import NotFoundError
from internal.dto.category import CategoryCU, CategoryR


logger = logging.getLogger(__name__)


async def get_categories(repo: ICategoryRepository) -> list[CategoryR]:
    categories = await repo.get_all()
    return [CategoryR.model_validate(c) for c in categories]


async def get_category(
    category_id: int, 
    repo: ICategoryRepository
) -> CategoryR:
    category = await repo.get(category_id)
    if category is None:
        raise NotFoundError("Category not found")
    return CategoryR.model_validate(category)


async def create_category(
    payload: CategoryCU, 
    repo: ICategoryRepository, 
    transaction: ITransactional
) -> int:
    category = await repo.create(**payload.model_dump())
    await transaction.commit()
    return category.id


async def update_category(
    category_id: int,
    payload: CategoryCU,
    repo: ICategoryRepository,
    transaction: ITransactional,
) -> int:
    category = await repo.update(category_id, **payload.model_dump(exclude_unset=True))
    if category is None:
        raise NotFoundError("Category not found")
    await transaction.commit()
    return category.id
