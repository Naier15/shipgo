from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from internal.adapters.base import BaseCRUD
from internal.models.service import Service as ServiceModel


class Service(BaseCRUD[ServiceModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, ServiceModel)

    async def get_with_relations(self, service_id: int) -> ServiceModel | None:
        result = await self.session.execute(
            select(ServiceModel)
            .options(selectinload(ServiceModel.supplier), selectinload(ServiceModel.category))
            .where(ServiceModel.id == service_id)
        )
        return result.scalar_one_or_none()

    async def get_some(self, skip: int = 0, limit: int = 10) -> list[ServiceModel]:
        result = await self.session.execute(
            select(ServiceModel)
            .options(
                selectinload(ServiceModel.supplier), 
                selectinload(ServiceModel.category),
                selectinload(ServiceModel.documents)
            )
            .offset(skip)
            .limit(limit)
            .order_by(-ServiceModel.id)
        )
        return list(result.scalars().all())

    async def get_by_supplier(self, supplier_id: int) -> list[ServiceModel]:
        result = await self.session.execute(
            select(ServiceModel).where(ServiceModel.supplier_id == supplier_id)
        )
        return list(result.scalars().all())
