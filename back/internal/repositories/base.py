from typing import Any, Generic, TypeVar
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.models.base import Base

T = TypeVar("T", bound=Base)


class BaseRepository(Generic[T]):
    '''
    Base class for all repositories, for example:
    - get(id: int) -> T | None,
    - get_some(skip: int = 0, limit: int = 10) -> list[T],
    - get_all() -> list[T],
    - create(**kwargs: Any) -> T,
    - update(id: int, **kwargs: Any) -> T | None,
    - delete(id: int) -> bool
    '''
    def __init__(self, session: AsyncSession, model: type[T]):
        self.session = session
        self.model = model

    async def get(self, id: int) -> T | None:
        result = await self.session.execute(select(self.model).where(self.model.id == id))
        return result.scalar_one_or_none()

    async def get_some(self, *, skip: int = 0, limit: int = 10) -> list[T]:
        result = await self.session.execute(
            select(self.model)
            .offset(skip)
            .limit(limit)
            .order_by(self.model.id)
        )
        return list(result.scalars().all())
    
    async def get_all(self) -> list[T]:
        result = await self.session.execute(
            select(self.model).order_by(self.model.id)
        )
        return list(result.scalars().all())

    async def create(self, **kwargs: Any) -> T:
        instance = self.model(**kwargs)
        self.session.add(instance)
        await self.session.flush()
        await self.session.refresh(instance)
        return instance

    async def update(self, id: int, **kwargs: Any) -> T | None:
        instance = await self.get(id)
        if instance is None:
            return None
        for key, value in kwargs.items():
            if hasattr(instance, key):
                setattr(instance, key, value)
        await self.session.flush()
        await self.session.refresh(instance)
        return instance

    async def delete(self, id: int) -> bool:
        instance = await self.get(id)
        if instance is None:
            return False
        await self.session.delete(instance)
        await self.session.flush()
        return True
