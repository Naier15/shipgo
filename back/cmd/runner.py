"""Общая инициализация Config/Postgres и безопасная работа с async-сессией для `cmd/*.py`."""

from __future__ import annotations

from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import TypeVar

from sqlalchemy.ext.asyncio import AsyncSession
from urllib.parse import quote_plus

from cmd.env import resolve_configs_env_path
from internal.core.config import configure, get_config
from pkg.logger import Logger
from pkg.postgres import Postgres, get_session

T = TypeVar("T")


def configure_database():
    """
    Загрузить `configs/.env`, собрать DSN и вызвать `Postgres.configure`.
    Возвращает объект конфигурации (например для Elasticsearch).
    """
    configure(resolve_configs_env_path())
    config = get_config()
    Logger.configure(config.LOG_FILE, level=config.LOG_LEVEL)
    logger = Logger.get(__name__)
    logger.info("cmd configure database: host=%s db=%s", config.DB_HOST, config.DB_NAME)
    Postgres.configure(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}",
    )
    return config


@asynccontextmanager
async def postgres_session() -> AsyncGenerator[AsyncSession, None]:
    """
    Одна сессия БД по паттерну FastAPI `get_session`: закрывает async-generator
    и вызывает `Postgres.close()` (как в скриптах до рефакторинга).
    """
    gen = get_session()
    session = await gen.__anext__()
    try:
        yield session
    finally:
        await gen.aclose()
        await Postgres.close()


async def run_with_session(fn: Callable[[AsyncSession], Awaitable[T]]) -> T:
    """`configure_database()` + одна сессия + вызов `fn(session)`."""
    configure_database()
    async with postgres_session() as session:
        return await fn(session)
