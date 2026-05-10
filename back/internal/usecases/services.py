import logging
from datetime import datetime, timezone

from internal.core.errors import ForbiddenError, NotFoundError
from internal.domain.services import can_archive_service, resolve_filter_category_ids
from internal.dto.service import ServiceC, ServiceR, ServiceU
from internal.interfaces.common import UnitOfWorkInterface
from internal.interfaces.services import (
    SearchInterface,
    ServiceRepoInterface,
)
from internal.interfaces.suppliers import SupplierRepoInterface
from internal.usecases.suppliers import ensure_supplier_for_user


logger = logging.getLogger(__name__)


async def get_services(
    repo: ServiceRepoInterface,
    skip: int = 0,
    limit: int = 10,
    category_id: int | None = None,
    category_ids: list[int] | None = None,
    supplier_id: int | None = None,
) -> list[ServiceR]:
    filter_category_ids = resolve_filter_category_ids(
        category_id=category_id,
        category_ids=category_ids,
    )
    services = await repo.get_some(
        skip=skip,
        limit=limit,
        category_ids=filter_category_ids,
        supplier_id=supplier_id,
    )
    return [ServiceR.model_validate(s) for s in services]


async def get_service(service_id: int, repo: ServiceRepoInterface) -> ServiceR:
    service = await repo.get_with_relations(service_id)
    if service is None:
        raise NotFoundError("Service not found")
    return ServiceR.model_validate(service)


async def create_service(
    payload: ServiceC,
    repo: ServiceRepoInterface,
    search: SearchInterface,
    uow: UnitOfWorkInterface,
    *,
    user_id: int,
    suppliers: SupplierRepoInterface,
) -> int:
    supplier = await ensure_supplier_for_user(repo=suppliers, user_id=user_id)

    service = await repo.create(
        **payload.model_dump(),
        supplier_id=supplier.id,
    )
    await search.index_service(service.id, service.title, service.description)
    try:
        await uow.commit()
    except Exception:
        await search.delete_service(service.id)
        raise

    return service.id


async def update_service(
    service_id: int,
    payload: ServiceU,
    repo: ServiceRepoInterface,
    search: SearchInterface,
    uow: UnitOfWorkInterface,
) -> int:
    old = await repo.get(service_id)
    if old is None:
        raise NotFoundError("Service not found")

    service = await repo.update(service_id, **payload.model_dump(exclude_unset=True))

    await search.index_service(service.id, service.title, service.description)
    try:
        await uow.commit()
    except Exception:
        await search.index_service(old.id, old.title, old.description)
        raise

    return service.id


async def search_services(
    q: str,
    repo: ServiceRepoInterface,
    search: SearchInterface,
    skip: int = 0,
    limit: int = 10,
    category_ids: list[int] | None = None,
) -> list[ServiceR]:
    ids = await search.search_services(q, skip, limit)
    if not ids:
        return []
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
    repo: ServiceRepoInterface,
    search: SearchInterface,
    uow: UnitOfWorkInterface,
    *,
    user_id: int,
) -> None:
    service = await repo.get_with_relations(service_id)
    if service is None:
        raise NotFoundError("Service not found")
    if not can_archive_service(
        supplier_user_id=service.supplier.user_id,
        user_id=user_id,
    ):
        raise ForbiddenError("You can only archive your own service")

    await repo.update(service_id, archive=datetime.now(timezone.utc))
    await search.delete_service(service_id)
    await uow.commit()