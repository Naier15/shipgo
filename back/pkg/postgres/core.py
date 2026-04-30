from collections.abc import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine


class Postgres:
    engine = None
    session_factory = None

    @classmethod
    def configure(cls, url: str) -> None:
        cls.engine = create_async_engine(url, echo=False)
        cls.session_factory = async_sessionmaker(
            cls.engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
        )

    @classmethod
    async def close(cls) -> None:
        if cls.engine is not None:
            await cls.engine.dispose()
            cls.engine = None
            cls.session_factory = None


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    if Postgres.session_factory is None:
        raise RuntimeError("Database is not initialized. Call Database.configure() on startup")
    async with Postgres.session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
