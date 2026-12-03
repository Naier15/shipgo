import logging

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import get_supplier_repo
from internal.interfaces.suppliers import SupplierRepoInterface
from internal.middleware.auth import (
    is_admin_from_token,
    require_admin_user_id,
    require_current_user_id,
)
from internal.usecases.suppliers import (
    create_supplier,
    get_my_supplier,
    get_supplier,
    list_supplier_titles,
    search_organisations,
    update_supplier,
)
from pkg.postgres import get_session
from internal.dto.supplier import OrganisationR, SupplierC, SupplierR, SupplierTitleR, SupplierU


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/suppliers",
    tags=["Suppliers"],
)


@router_v1.get("/me", response_model=SupplierR, status_code=status.HTTP_200_OK)
async def get_my_supplier_(
    repo: SupplierRepoInterface = Depends(get_supplier_repo),
    user_id: int = Depends(require_current_user_id),
) -> SupplierR:
    return await get_my_supplier(user_id=user_id, repo=repo)


@router_v1.get("", response_model=list[SupplierTitleR], status_code=status.HTTP_200_OK)
async def list_suppliers_(
    repo: SupplierRepoInterface = Depends(get_supplier_repo),
    _: int = Depends(require_admin_user_id),
) -> list[SupplierTitleR]:
    return await list_supplier_titles(repo=repo)


@router_v1.get("/search", response_model=list[OrganisationR], status_code=status.HTTP_200_OK)
async def search_organisations_(
    inn: str | None = Query(default=None),
    org: str | None = Query(default=None),
    _: int = Depends(require_current_user_id),
) -> list[OrganisationR]:
    return await search_organisations(inn=inn, org=org)


@router_v1.get("/{supplier_id}", response_model=SupplierR, status_code=status.HTTP_200_OK)
async def get_supplier_(
    supplier_id: int,
    repo: SupplierRepoInterface = Depends(get_supplier_repo),
    user_id: int = Depends(require_current_user_id),
    is_admin: bool = Depends(is_admin_from_token),
) -> SupplierR:
    return await get_supplier(
        supplier_id=supplier_id,
        repo=repo,
        user_id=user_id,
        is_admin=is_admin,
    )


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_supplier_(
    payload: SupplierC,
    repo: SupplierRepoInterface = Depends(get_supplier_repo),
    session: AsyncSession = Depends(get_session),
    user_id: int = Depends(require_current_user_id),
) -> int:
    return await create_supplier(payload, repo, session, user_id=user_id)


@router_v1.put("/{supplier_id}", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_supplier_(
    supplier_id: int,
    payload: SupplierU,
    repo: SupplierRepoInterface = Depends(get_supplier_repo),
    session: AsyncSession = Depends(get_session),
    user_id: int = Depends(require_current_user_id),
    is_admin: bool = Depends(is_admin_from_token),
) -> int:
    return await update_supplier(
        supplier_id,
        payload,
        repo,
        session,
        user_id=user_id,
        is_admin=is_admin,
    )
