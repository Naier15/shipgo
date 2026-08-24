import logging

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import get_search_service, get_service_repo, get_supplier_repo
from internal.interfaces.services import SearchInterface, ServiceRepoInterface
from internal.interfaces.suppliers import SupplierRepoInterface
from internal.middleware.auth import (
    is_admin_from_token,
    require_access_token,
    require_admin_user_id,
    require_current_user_id,
)
from internal.usecases.services import (
    archive_service,
    create_service,
    get_admin_owned_services,
    get_cached_search_services,
    get_service,
    get_services,
    update_service,
)
from pkg.metrics import record_phone_reveal, record_service_full_info
from pkg.postgres import get_session
from internal.dto.service import ServiceC, ServiceR, ServiceU


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/services", 
    tags=["Services"]
)


@router_v1.get("", response_model=list[ServiceR], status_code=status.HTTP_200_OK)
async def list_services_(
    skip: int = 0,
    limit: int = 10,
    category_id: int | None = None,
    category_ids: list[int] | None = Query(default=None),
    supplier_id: int | None = None,
    repo: ServiceRepoInterface = Depends(get_service_repo),
) -> list[ServiceR]:
    return await get_services(
        repo,
        skip=skip,
        limit=limit,
        category_id=category_id,
        category_ids=category_ids,
        supplier_id=supplier_id,
    )


@router_v1.get("/mine", response_model=list[ServiceR], status_code=status.HTTP_200_OK)
async def list_admin_owned_services_(
    repo: ServiceRepoInterface = Depends(get_service_repo),
    admin_id: int = Depends(require_admin_user_id),
) -> list[ServiceR]:
    """Все неархивные услуги по всем supplier, привязанным к admin-аккаунту."""
    return await get_admin_owned_services(repo, user_id=admin_id)


@router_v1.get("/search", response_model=list[ServiceR])
async def search_services_(
    q: str,
    skip: int = 0,
    limit: int = 10,
    category_ids: list[int] | None = Query(default=None),
    repo: ServiceRepoInterface = Depends(get_service_repo),
    search: SearchInterface = Depends(get_search_service),
) -> list[ServiceR]:
    return await get_cached_search_services(q, repo, search, skip, limit, category_ids)


@router_v1.get("/{service_id}", response_model=ServiceR, status_code=status.HTTP_200_OK)
async def get_service_(
    service_id: int,
    repo: ServiceRepoInterface = Depends(get_service_repo),
) -> ServiceR:
    return await get_service(service_id, repo)


@router_v1.post("/{service_id}/phone-reveal", status_code=status.HTTP_204_NO_CONTENT)
async def record_phone_reveal_(
    service_id: int,
    repo: ServiceRepoInterface = Depends(get_service_repo),
) -> None:
    """Публичная фиксация нажатия «Показать номер» (метрика Prometheus)."""
    await get_service(service_id, repo)
    record_phone_reveal(service_id=service_id)


@router_v1.post("/{service_id}/full-info", status_code=status.HTTP_204_NO_CONTENT)
async def record_service_full_info_(
    service_id: int,
    repo: ServiceRepoInterface = Depends(get_service_repo),
) -> None:
    """Публичная фиксация нажатия «Полная информация» в модалке (метрика Prometheus)."""
    await get_service(service_id, repo)
    record_service_full_info(service_id=service_id)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_services_(
    service: ServiceC,
    repo: ServiceRepoInterface = Depends(get_service_repo),
    search: SearchInterface = Depends(get_search_service),
    suppliers: SupplierRepoInterface = Depends(get_supplier_repo),
    session: AsyncSession = Depends(get_session),
    current_user_id: int = Depends(require_current_user_id),
    is_admin: bool = Depends(is_admin_from_token),
) -> int:
    return await create_service(
        service,
        repo,
        search,
        session,
        user_id=current_user_id,
        suppliers=suppliers,
        is_admin=is_admin,
    )


@router_v1.put("", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_services_(
    service_id: int,
    service: ServiceU,
    repo: ServiceRepoInterface = Depends(get_service_repo),
    search: SearchInterface = Depends(get_search_service),
    session: AsyncSession = Depends(get_session),
    _: dict = Depends(require_access_token),
) -> int:
    return await update_service(service_id, service, repo, search, session)


@router_v1.post("/{service_id}/archive", status_code=status.HTTP_204_NO_CONTENT)
async def archive_service_(
    service_id: int,
    current_user_id: int = Depends(require_current_user_id),
    repo: ServiceRepoInterface = Depends(get_service_repo),
    search: SearchInterface = Depends(get_search_service),
    session: AsyncSession = Depends(get_session),
) -> None:
    await archive_service(
        service_id=service_id,
        repo=repo,
        search=search,
        uow=session,
        user_id=current_user_id,
    )