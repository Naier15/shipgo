import logging
from datetime import datetime, timezone

from elastic_transport import (
    ConnectionError as EsConnectionError,
    ConnectionTimeout as EsConnectionTimeout,
)

from internal.core.errors import ForbiddenError, NotFoundError
from internal.dto.service import ServiceC, ServiceR, ServiceU
from internal.interfaces.common import UnitOfWorkInterface
from internal.interfaces.services import (
    SearchInterface,
    ServiceRepoInterface,
)
from internal.interfaces.suppliers import SupplierRepoInterface
from internal.usecases.suppliers import ensure_supplier_for_user
from pkg.cache.lru import AsyncLruCache


logger = logging.getLogger(__name__)

SEARCH_CACHE_SIZE = 20

_search_cache: AsyncLruCache[tuple, list[ServiceR]] = AsyncLruCache(maxsize=SEARCH_CACHE_SIZE)


async def get_services(
    repo: ServiceRepoInterface,
    skip: int = 0,
    limit: int = 10,
    category_id: int | None = None,
    category_ids: list[int] | None = None,
    supplier_id: int | None = None,
    user_id: int | None = None,
) -> list[ServiceR]:
    filter_category_ids = category_ids

    if filter_category_ids is None:
        filter_category_ids = [category_id]

    services = await repo.get_some(
        skip=skip,
        limit=limit,
        category_ids=filter_category_ids,
        supplier_id=supplier_id,
        user_id=user_id,
    )
    return [ServiceR.model_validate(s) for s in services]


ADMIN_OWNED_SERVICES_LIMIT = 500


async def get_admin_owned_services(
    repo: ServiceRepoInterface,
    *,
    user_id: int,
) -> list[ServiceR]:
    return await get_services(
        repo,
        skip=0,
        limit=ADMIN_OWNED_SERVICES_LIMIT,
        user_id=user_id,
    )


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
    is_admin: bool = False,
) -> int:
    data = payload.model_dump()
    requested_supplier_id = data.pop("supplier_id", None)

    if requested_supplier_id is not None:
        if not is_admin:
            raise ForbiddenError("Only admin can attach service to another supplier")
        supplier = await suppliers.get(requested_supplier_id)
        if supplier is None:
            raise NotFoundError("Supplier not found")
    else:
        supplier = await ensure_supplier_for_user(repo=suppliers, user_id=user_id)

    service = await repo.create(
        **data,
        supplier_id=supplier.id,
    )
    await search.index_service(service.id, service.title, service.description)
    try:
        await uow.commit()
    except Exception:
        await search.delete_service(service.id)
        raise

    await clear_search_services_cache()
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

    await clear_search_services_cache()
    return service.id


def _search_cache_key(
    q: str,
    skip: int,
    limit: int,
    category_ids: list[int] | None,
) -> tuple:
    categories = tuple(sorted(category_ids)) if category_ids is not None else None
    return (q, skip, limit, categories)


def _clone_services(services: list[ServiceR]) -> list[ServiceR]:
    return [service.model_copy(deep=True) for service in services]


async def get_cached_search_services(
    q: str,
    repo: ServiceRepoInterface,
    search: SearchInterface,
    skip: int = 0,
    limit: int = 10,
    category_ids: list[int] | None = None,
) -> list[ServiceR]:
    key = _search_cache_key(q, skip, limit, category_ids)
    cached = await _search_cache.get(key)
    if cached is not None:
        return _clone_services(cached)

    result = await search_services(q, repo, search, skip, limit, category_ids)
    await _search_cache.set(key, _clone_services(result))
    return result


async def clear_search_services_cache() -> None:
    await _search_cache.clear()


async def search_services(
    q: str,
    repo: ServiceRepoInterface,
    search: SearchInterface,
    skip: int = 0,
    limit: int = 10,
    category_ids: list[int] | None = None,
) -> list[ServiceR]:
    try:
        ids = await search.search_services(q, skip, limit)
    except (EsConnectionError, EsConnectionTimeout) as exc:
        logger.warning(
            "elasticsearch unavailable, returning service list instead of search: %s",
            exc,
        )
        return await get_services(
            repo,
            skip=skip,
            limit=limit,
            category_ids=category_ids,
        )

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


def can_archive_service(*, supplier_user_id: int | None, user_id: int) -> bool:
    return supplier_user_id is not None and supplier_user_id == user_id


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
    await clear_search_services_cache()