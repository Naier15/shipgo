import logging

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.supplier import Supplier as SupplierAdapter
from internal.dto.supplier import SupplierC, SupplierU
from pkg.utils import format_phone

logger = logging.getLogger(__name__)


async def create_supplier(
    payload: SupplierC,
    session: AsyncSession,
    *,
    user_id: int,
) -> int:
    repo = SupplierAdapter(session)
    payload.phone = format_phone(payload.phone)
    supplier = await repo.create(
        created_by_user_id=user_id,
        **payload.model_dump(),
    )
    await session.commit()
    return supplier.id


async def update_supplier(
    supplier_id: int,
    payload: SupplierU,
    session: AsyncSession,
    *,
    user_id: int,
) -> int:
    repo = SupplierAdapter(session)
    supplier = await repo.get(supplier_id)
    if supplier is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found",
        )
    if supplier.created_by_user_id is None or supplier.created_by_user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update supplier you created",
        )
    payload.phone = format_phone(payload.phone)
    updated = await repo.update(
        supplier_id,
        **payload.model_dump(exclude_unset=True),
    )
    assert updated is not None
    await session.commit()
    return updated.id
