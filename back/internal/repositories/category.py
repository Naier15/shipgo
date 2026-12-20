from sqlalchemy.ext.asyncio import AsyncSession

from .base import BaseRepository
from internal.models import Category


class CategoryRepository(BaseRepository[Category]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Category)