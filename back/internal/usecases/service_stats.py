from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.models.service import Service


async def fetch_service_stats(session: AsyncSession) -> tuple[int, int, list[int]]:
    total = await session.scalar(select(func.count()).select_from(Service)) or 0
    active = await session.scalar(
        select(func.count()).select_from(Service).where(Service.archive.is_(None))
    ) or 0
    rows = await session.execute(select(Service.id).order_by(Service.id))
    service_ids = [row[0] for row in rows.all()]
    return total, active, service_ids
