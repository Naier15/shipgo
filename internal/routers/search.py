from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from internal.dto.service import ServiceR
from internal.usecases.search import search_services
from pkg.postgres import get_session


router_v1 = APIRouter(prefix="/v1/search", tags=["search"])


@router_v1.get("/", response_model=list[ServiceR])
async def search(
    q: str,
    skip: int = 0,
    limit: int = 10,
    session: AsyncSession = Depends(get_session),
):
    return await search_services(q, session, skip, limit)
