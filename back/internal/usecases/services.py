import logging
from datetime import datetime, timezone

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
    category_id: int | None = None,
    category_ids: list[int] | None = None,
    supplier_id: int | None = None,
) -> list[ServiceR]:
    repo = ServiceAdapter(session)
    filter_category_ids = category_ids
    if filter_category_ids is None and category_id is not None:
        filter_category_ids = [category_id]
    services = await repo.get_some(
        skip=skip,
        limit=limit,
        category_ids=filter_category_ids,
        supplier_id=supplier_id,
    )
    return [ServiceR.model_validate(s) for s in services]


async def get_service(service_id: int, session: AsyncSession) -> ServiceR:
    repo = ServiceAdapter(session)
    service = await repo.get_with_relations(service_id)
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    return ServiceR.model_validate(service)


async def create_service(
    payload: ServiceC, 
    session: AsyncSession, 
    elastic: Elastic
) -> int:
    repo = ServiceAdapter(session)
    service = await repo.create(**payload.model_dump())

    search = SearchAdapter(elastic)
    await search.index_service(service.id, service.title, service.description)
    try:
        await session.commit()
    except Exception:
        await search.delete_service(service.id)
        raise

    return service.id


async def update_service(
    service_id: int, 
    payload: ServiceU, 
    session: AsyncSession, 
    elastic: Elastic
) -> int:
    repo = ServiceAdapter(session)

    old = await repo.get(service_id)
    if old is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )

    service = await repo.update(service_id, **payload.model_dump(exclude_unset=True))

    search = SearchAdapter(elastic)
    await search.index_service(service.id, service.title, service.description)
    try:
        await session.commit()
    except Exception:
        await search.index_service(old.id, old.title, old.description)
        raise

    return service.id


async def search_services(
    q: str,
    session: AsyncSession,
    elastic: Elastic,
    skip: int = 0,
    limit: int = 10,
    category_ids: list[int] | None = None,
) -> list[ServiceR]:
    search = SearchAdapter(elastic)
    ids = await search.search_services(q, skip, limit)
    if not ids:
        return []
    repo = ServiceAdapter(session)
    services = [await repo.get_with_relations(id) for id in ids]
    if category_ids is not None:
        allowed_category_ids = set(category_ids)
        services = [
            service
            for service in services
            if service is not None and service.category_id in allowed_category_ids
        ]
    return [ServiceR.model_validate(s) for s in services if s is not None]


async def archive_service(
    service_id: int,
    session: AsyncSession,
    *,
    user_id: int,
    elastic: Elastic,
) -> None:
    repo = ServiceAdapter(session)
    service = await repo.get_with_relations(service_id)
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    if service.supplier.created_by_user_id is None or service.supplier.created_by_user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only archive your own service",
        )

    await repo.update(service_id, archive=datetime.now(timezone.utc))
    search = SearchAdapter(elastic)
    await search.delete_service(service_id)
    await session.commit()