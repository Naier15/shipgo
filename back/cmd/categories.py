"""Заполнение таблицы category фиксированным списком (скрипт для Makefile / CI)."""

from __future__ import annotations

import asyncio
import os
from urllib.parse import quote_plus

from sqlalchemy import select

from internal.core.config import Config, get_config
from internal.models.category import Category as CategoryModel
from pkg.postgres import Postgres, get_session


def _resolve_env_path() -> str:
    repo_configs = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "configs", ".env"),
    )
    candidates = [
        "/configs/.env",
        repo_configs,
        "configs/.env",
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError(
        "Не найден configs/.env: положите файл или смонтируйте /configs/.env в контейнере.",
    )


CATEGORIES: list[tuple[int, str]] = [
    (1, "Бункеровка"),
    (2, "Услуги специалистов"),
    (3, "Ремонт"),
    (4, "Танки"),
    (5, "Радио"),
    (6, "Сюрвей"),
    (7, "Маломерные суда"),
    (8, "Запчасти"),
    (9, "Крюинг"),
]


async def main() -> None:
    env_path = _resolve_env_path()
    Config.configure(env_path)
    config = get_config()

    Postgres.configure(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}",
    )

    gen = get_session()
    session = await gen.__anext__()
    try:
        inserted = 0
        updated = 0
        for cat_id, title in CATEGORIES:
            result = await session.execute(select(CategoryModel).where(CategoryModel.id == cat_id))
            existing = result.scalar_one_or_none()
            if existing is None:
                session.add(CategoryModel(id=cat_id, title=title))
                inserted += 1
            elif existing.title != title:
                existing.title = title
                updated += 1

        await session.commit()
        print(f"Категории: добавлено {inserted}, обновлено названий {updated}, всего записей в списке {len(CATEGORIES)}.")
    finally:
        await gen.aclose()
        await Postgres.close()


if __name__ == "__main__":
    asyncio.run(main())
