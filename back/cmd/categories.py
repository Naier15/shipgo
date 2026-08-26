"""Заполнение таблицы category фиксированным списком (скрипт для Makefile / CI)."""

from __future__ import annotations

import asyncio
import logging
from time import perf_counter

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from cmd.runner import run_with_session
from internal.models.category import Category as CategoryModel
from pkg.metrics import observe_cli_job

logger = logging.getLogger(__name__)


CATEGORIES: list[tuple[int, str]] = [
    (1, "Бункеровка"),
    (2, "Услуги специалистов"),
    (3, "Ремонт"),
    (4, "Танки"),
    (5, "Радио"),
    (6, "Сюрвей"),
    (7, "Маломерные суда"),
    (8, "Запчасти"),
    (9, "Рейдовые катера"),
    (10, "Причальные стенки"),
    (11, "Судовое снабжение"),
]


async def seed_categories(session: AsyncSession) -> tuple[int, int]:
    logger.info("categories seeding started")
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
    logger.info("categories seeding finished: inserted=%s updated=%s total=%s", inserted, updated, len(CATEGORIES))
    print(
        f"Категории: добавлено {inserted}, обновлено названий {updated}, "
        f"всего записей в списке {len(CATEGORIES)}.",
    )
    return inserted, updated


async def main() -> None:
    t0 = perf_counter()
    success = False
    inserted = 0
    updated = 0

    async def _run(session: AsyncSession) -> None:
        nonlocal inserted, updated, success
        inserted, updated = await seed_categories(session)
        success = True

    try:
        await run_with_session(_run)
    finally:
        observe_cli_job(
            "categories",
            duration_seconds=perf_counter() - t0,
            success=success,
            processed_inserted=inserted if success else None,
            processed_updated=updated if success else None,
        )


if __name__ == "__main__":
    asyncio.run(main())
