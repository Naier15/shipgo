import logging

from internal.core.errors import NotFoundError
from internal.dto.category import CategoryCU, CategoryR
from internal.interfaces.categories import CategoryRepoInterface
from internal.interfaces.common import UnitOfWorkInterface


logger = logging.getLogger(__name__)


async def get_categories(repo: CategoryRepoInterface) -> list[CategoryR]:
    categories = await repo.get_all()
    return [CategoryR.model_validate(c) for c in categories]


async def get_category(category_id: int, repo: CategoryRepoInterface) -> CategoryR:
    category = await repo.get(category_id)
    if category is None:
        raise NotFoundError("Category not found")
    return CategoryR.model_validate(category)


async def create_category(payload: CategoryCU, repo: CategoryRepoInterface, uow: UnitOfWorkInterface) -> int:
    category = await repo.create(**payload.model_dump())
    await uow.commit()
    return category.id


async def update_category(
    category_id: int,
    payload: CategoryCU,
    repo: CategoryRepoInterface,
    uow: UnitOfWorkInterface,
) -> int:
    category = await repo.update(category_id, **payload.model_dump(exclude_unset=True))
    if category is None:
        raise NotFoundError("Category not found")
    await uow.commit()
    return category.id
