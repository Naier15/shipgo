from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseCRUD
from internal.models.session import Session as SessionModel


class SessionCRUD(BaseCRUD[SessionModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, SessionModel)

    async def get_by_user_id(self, user_id: int) -> list[SessionModel]:
        result = await self.session.execute(
            select(SessionModel).where(SessionModel.user_id == user_id)
        )
        return list(result.scalars().all())
