from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseCRUD
from internal.models.session import Session as SessionModel


class Session(BaseCRUD[SessionModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, SessionModel)

    async def get_by_user_id(self, user_id: int) -> list[SessionModel]:
        result = await self.session.execute(
            select(SessionModel).where(SessionModel.user_id == user_id)
        )
        return list(result.scalars().all())

    async def get_by_refresh_token_hash(self, token_hash: str) -> SessionModel | None:
        result = await self.session.execute(
            select(SessionModel).where(SessionModel.refresh_token_hash == token_hash)
        )
        return result.scalar_one_or_none()
