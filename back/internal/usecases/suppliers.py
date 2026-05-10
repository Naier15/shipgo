import logging

from internal.core.errors import ForbiddenError, NotFoundError
from internal.domain.suppliers import is_owner, normalize_phone
from internal.dto.supplier import SupplierC, SupplierR, SupplierU
from internal.interfaces.common import UnitOfWorkInterface
from internal.interfaces.suppliers import SupplierRepoInterface

logger = logging.getLogger(__name__)


async def ensure_supplier_for_user(
    *,
    repo: SupplierRepoInterface,
    user_id: int,
):
    row = await repo.get_by_user_id(user_id)
    if row is not None:
        return row
    return await repo.create(user_id=user_id, title="")


async def get_my_supplier(
    *,
    user_id: int,
    repo: SupplierRepoInterface,
) -> SupplierR:
    row = await ensure_supplier_for_user(repo=repo, user_id=user_id)
    return SupplierR.model_validate(row)


async def create_stub_supplier_for_user(
    *,
    repo: SupplierRepoInterface,
    user_id: int,
) -> None:
    """Черновик профиля поставщика при регистрации."""
    await ensure_supplier_for_user(repo=repo, user_id=user_id)


async def create_supplier(
    payload: SupplierC,
    repo: SupplierRepoInterface,
    uow: UnitOfWorkInterface,
    *,
    user_id: int,
) -> int:
    payload.phone = normalize_phone(payload.phone)
    supplier = await repo.create(
        user_id=user_id,
        **payload.model_dump(),
    )
    await uow.commit()
    return supplier.id


async def update_supplier(
    supplier_id: int,
    payload: SupplierU,
    repo: SupplierRepoInterface,
    uow: UnitOfWorkInterface,
    *,
    user_id: int,
) -> int:
    supplier = await repo.get(supplier_id)
    if supplier is None:
        raise NotFoundError("Supplier not found")
    if not is_owner(supplier_user_id=supplier.user_id, user_id=user_id):
        raise ForbiddenError("You can only update supplier you created")
    payload.phone = normalize_phone(payload.phone)
    updated = await repo.update(
        supplier_id,
        **payload.model_dump(exclude_unset=True),
    )
    assert updated is not None
    await uow.commit()
    return updated.id
