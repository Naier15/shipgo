import logging

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from internal.dto.service import ServiceC, ServiceR, ServiceU
from pkg.elasticsearch import Elastic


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

    search = SearchAdapter(Elastic.get_client())
    await search.index_service(service.id, service.title, service.description)
    try:
        await session.commit()
    except Exception:
        await search.delete_service(service.id)
        raise

    return service.id


async def update_service(service_id: int, payload: ServiceU, session: AsyncSession) -> int:
    repo = ServiceAdapter(session)

    old = await repo.get(service_id)
    if old is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )

    service = await repo.update(service_id, **payload.model_dump(exclude_unset=True))

    search = SearchAdapter(Elastic.get_client())
    await search.index_service(service.id, service.title, service.description)
    try:
        await session.commit()
    except Exception:
        await search.index_service(old.id, old.title, old.description)
        raise

    return service.id
