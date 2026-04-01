import logging

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.service import Service as ServiceAdapter
from internal.dto.services import ServiceC, ServiceR, ServiceU


logger = logging.getLogger(__name__)


async def get_services(
    session: AsyncSession, 
    skip: int = 0, 
    limit: int = 10,
    category_id: int | None = None
) -> list[ServiceR]:
    repo = ServiceAdapter(session)
    services = await repo.get_some(skip=skip, limit=limit, category_id=category_id)
    return [ServiceR.model_validate(s) for s in services]


async def get_service(service_id: int, session: AsyncSession) -> ServiceR:
    repo = ServiceAdapter(session)
    service = await repo.get_with_relations(service_id)
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    return ServiceR.model_validate(service)


async def create_service(payload: ServiceC, session: AsyncSession) -> int:
    repo = ServiceAdapter(session)
    service = await repo.create(**payload.model_dump())
    await session.commit()
    return service.id


async def update_service(service_id: int, payload: ServiceU, session: AsyncSession) -> int:
    repo = ServiceAdapter(session)
    service = await repo.update(service_id, **payload.model_dump(exclude_unset=True))
    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )
    await session.commit()
    return service.id