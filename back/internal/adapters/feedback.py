from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseCRUD
from internal.models.feedback import Feedback as FeedbackModel


class FeedbackRepository(BaseCRUD[FeedbackModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, FeedbackModel)
