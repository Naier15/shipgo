from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from internal.adapters.base import BaseCRUD
from internal.models.category import Category as CategoryModel


class Category(BaseCRUD[CategoryModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, CategoryModel)