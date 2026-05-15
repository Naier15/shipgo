import logging

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import get_supplier_repo
from internal.interfaces.suppliers import SupplierRepoInterface
from internal.middleware.auth import require_current_user_id
from internal.usecases.suppliers import create_supplier, get_my_supplier, update_supplier
from pkg.postgres import get_session
from internal.dto.supplier import SupplierC, SupplierR, SupplierU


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
) -> int:
    return await update_supplier(supplier_id, payload, repo, session, user_id=user_id)
