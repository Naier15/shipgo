from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from internal.models import Service


async def fetch_service_stats(session: AsyncSession) -> tuple[int, int]:
    total = await session.scalar(select(func.count()).select_from(Service)) or 0
    active = await session.scalar(
        select(func.count()).select_from(Service).where(Service.archive.is_(None))
    ) or 0
    return total, active
