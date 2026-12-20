from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from internal.adapters import BaseRepository
from internal.models.service import Service as ServiceModel
from internal.models.supplier import Supplier as SupplierModel


class Service(BaseRepository[ServiceModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, ServiceModel)

    async def get_with_relations(self, service_id: int) -> ServiceModel | None:
        result = await self.session.execute(
            select(ServiceModel)
            .options(
                selectinload(ServiceModel.supplier),
                selectinload(ServiceModel.category),
                selectinload(ServiceModel.documents),
            )
            .where(
                ServiceModel.id == service_id,
                ServiceModel.archive.is_(None),
            )
        )
        return result.scalar_one_or_none()

    async def get_some(
        self, 
        skip: int = 0, 
        limit: int = 10, 
        category_ids: list[int] | None = None,
        supplier_id: int | None = None,
        user_id: int | None = None,
    ) -> list[ServiceModel]:
        query = (
            select(ServiceModel)
            .options(
                selectinload(ServiceModel.supplier), 
                selectinload(ServiceModel.category),
                selectinload(ServiceModel.documents)
            )
        )
        if category_ids is not None:
            if len(category_ids) == 0:
                return []
            query = query.where(ServiceModel.category_id.in_(category_ids))
        if supplier_id is not None:
            query = query.where(ServiceModel.supplier_id == supplier_id)
        if user_id is not None:
            query = query.join(ServiceModel.supplier).where(SupplierModel.user_id == user_id)
        query = query.where(ServiceModel.archive.is_(None))

        query = (
            query.offset(skip)
            .limit(limit)
            .order_by(-ServiceModel.id)
        )

        result = await self.session.execute(query)
        return list(result.scalars().all())

    async def get_all_with_relations(self) -> list[ServiceModel]:
        result = await self.session.execute(
            select(ServiceModel).options(
                selectinload(ServiceModel.supplier),
                selectinload(ServiceModel.category),
                selectinload(ServiceModel.documents),
            )
        )
        return list(result.scalars().all())

    async def get_by_supplier(self, supplier_id: int) -> list[ServiceModel]:
        result = await self.session.execute(
            select(ServiceModel).where(ServiceModel.supplier_id == supplier_id)
        )
        return list(result.scalars().all())
