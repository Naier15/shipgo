import logging

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.usecases.services import create_service, get_service, get_services, update_service
from pkg.postgres import get_session
from internal.dto.services import ServiceC, ServiceR, ServiceU


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/services", 
    tags=["Services"]
)


@router_v1.get("", response_model=list[ServiceR], status_code=status.HTTP_200_OK)
async def get_services_(
    skip: int = 0,
    limit: int = 10,
    category_id: int | None = None,
    session: AsyncSession = Depends(get_session),
) -> list[ServiceR]:
    return await get_services(session, skip=skip, limit=limit, category_id=category_id)


@router_v1.get("/{service_id}", response_model=ServiceR, status_code=status.HTTP_200_OK)
async def get_services_(
    service_id: int,
    session: AsyncSession = Depends(get_session),
) -> ServiceR:
    return await get_service(service_id, session)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_services_(
    service: ServiceC,
    session: AsyncSession = Depends(get_session),
) -> int:
    return await create_service(service, session)


@router_v1.put("", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_services_(
    service_id: int,
    service: ServiceU,
    session: AsyncSession = Depends(get_session),
) -> int:
    return await update_service(service_id, service, session)