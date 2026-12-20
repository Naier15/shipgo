from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .base import BaseRepository
from internal.models import Session


class SessionRepository(BaseRepository[Session]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Session)

    async def get_by_user_id(self, user_id: int) -> list[Session]:
        result = await self.session.execute(
            select(Session).where(Session.user_id == user_id)
        )
        return list(result.scalars().all())

    async def get_by_refresh_token_hash(self, token_hash: str) -> Session | None:
        result = await self.session.execute(
            select(Session).where(Session.refresh_token == token_hash)
        )
        return result.scalar_one_or_none()

    async def get_by_refresh_token_hash_for_update(self, token_hash: str) -> Session | None:
        result = await self.session.execute(
            select(Session)
            .where(Session.refresh_token == token_hash)
            .with_for_update()
        )
        return result.scalar_one_or_none()

    async def get_active_by_user_id_for_update(self, user_id: int) -> list[Session]:
        result = await self.session.execute(
            select(Session)
            .where(Session.user_id == user_id)
            .with_for_update()
        )
        return list[Session](result.scalars().all())
