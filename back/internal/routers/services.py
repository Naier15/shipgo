import logging

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.middleware.auth import require_access_token, require_current_user_id
from internal.usecases.services import archive_service, create_service, get_service, get_services, search_services, update_service
from pkg.elasticsearch.core import Elastic, get_elastic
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
    session: AsyncSession = Depends(get_session),
) -> list[ServiceR]:
    return await get_services(
        session,
        skip=skip,
        limit=limit,
        category_id=category_id,
        category_ids=category_ids,
        supplier_id=supplier_id,
    )


@router_v1.get("/search", response_model=list[ServiceR])
async def search_services_(
    q: str,
    skip: int = 0,
    limit: int = 10,
    category_ids: list[int] | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
    elastic: Elastic = Depends(get_elastic),
) -> list[ServiceR]:
    return await search_services(q, session, elastic, skip, limit, category_ids)


@router_v1.get("/{service_id}", response_model=ServiceR, status_code=status.HTTP_200_OK)
async def get_service_(
    service_id: int,
    session: AsyncSession = Depends(get_session),
) -> ServiceR:
    return await get_service(service_id, session)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_services_(
    service: ServiceC,
    session: AsyncSession = Depends(get_session),
    elastic: Elastic = Depends(get_elastic),
    _: dict = Depends(require_access_token),
) -> int:
    return await create_service(service, session, elastic)


@router_v1.put("", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_services_(
    service_id: int,
    service: ServiceU,
    session: AsyncSession = Depends(get_session),
    elastic: Elastic = Depends(get_elastic),
    _: dict = Depends(require_access_token),
) -> int:
    return await update_service(service_id, service, session, elastic)


@router_v1.post("/{service_id}/archive", status_code=status.HTTP_204_NO_CONTENT)
async def archive_service_(
    service_id: int,
    current_user_id: int = Depends(require_current_user_id),
    session: AsyncSession = Depends(get_session),
    elastic: Elastic = Depends(get_elastic),
) -> None:
    await archive_service(
        service_id=service_id,
        session=session,
        user_id=current_user_id,
        elastic=elastic,
    )