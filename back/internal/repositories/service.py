from typing import override
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from .base import BaseRepository
from internal.models import Service, Supplier


class ServiceRepository(BaseRepository[Service]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Service)

    async def get_with_relations(self, service_id: int) -> Service | None:
        result = await self.session.execute(
            select(Service)
            .options(
                selectinload(Service.supplier),
                selectinload(Service.category),
                selectinload(Service.documents),
            )
            .where(
                Service.id == service_id,
                Service.archive.is_(None),
            )
        )
        return result.scalar_one_or_none()

    @override
    async def get_some(
        self, 
        skip: int = 0, 
        limit: int = 10, 
        category_ids: list[int] | None = None,
        supplier_id: int | None = None,
        user_id: int | None = None,
    ) -> list[Service]:
        query = (
            select(Service)
            .options(
                selectinload(Service.supplier), 
                selectinload(Service.category),
                selectinload(Service.documents)
            )
        )
        if category_ids is not None:
            if len(category_ids) == 0:
                return []
            query = query.where(Service.category_id.in_(category_ids))
        if supplier_id is not None:
            query = query.where(Service.supplier_id == supplier_id)
        if user_id is not None:
            query = query.join(Service.supplier).where(Supplier.user_id == user_id)
        query = query.where(Service.archive.is_(None))

        query = (
            query.offset(skip)
            .limit(limit)
            .order_by(-Service.id)
        )

        result = await self.session.execute(query)
        return list(result.scalars().all())

    async def get_all_with_relations(self) -> list[Service]:
        result = await self.session.execute(
            select(Service).options(
                selectinload(Service.supplier),
                selectinload(Service.category),
                selectinload(Service.documents),
            )
        )
        return list(result.scalars().all())

    async def get_by_supplier(self, supplier_id: int) -> list[Service]:
        result = await self.session.execute(
            select(Service).where(Service.supplier_id == supplier_id)
        )
        return list(result.scalars().all())

    async def get_stats(self) -> tuple[int, int]:
        total = await self.session.scalar(
            select(func.count()).select_from(Service)
        ) or 0
        active = await self.session.scalar(
            select(func.count()).select_from(Service).where(Service.archive.is_(None))
        ) or 0
        return active, total
