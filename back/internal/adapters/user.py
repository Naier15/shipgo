from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from internal.adapters.base import BaseRepository
from internal.models.user import User as UserModel


class User(BaseRepository[UserModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, UserModel)

    async def get_by_email(self, email: str) -> UserModel | None:
        result = await self.session.execute(
            select(UserModel).where(UserModel.email == email)
        )
        return result.scalar_one_or_none()

    async def get_by_phone(self, phone: str) -> UserModel | None:
        result = await self.session.execute(
            select(UserModel).where(UserModel.phone == phone)
        )
        return result.scalar_one_or_none()
