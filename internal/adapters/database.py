from collections.abc import AsyncGenerator
from urllib.parse import quote_plus
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from internal.core.config import the_config

_async_url = (
    f"postgresql+asyncpg://{the_config.DB_USER}:{quote_plus(the_config.DB_PASS)}"
    f"@{the_config.DB_HOST}:{the_config.DB_PORT}/{the_config.DB_NAME}"
)

engine = create_async_engine(_async_url, echo=False)
async_session_factory = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
)

async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
