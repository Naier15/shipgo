from sqlalchemy.ext.asyncio import AsyncSession

from .base import BaseRepository
from internal.models import Feedback


class FeedbackRepository(BaseRepository[Feedback]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Feedback)
