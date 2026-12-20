import logging

from internal.core.errors import ApplicationError, ForbiddenError, NotFoundError, ValidationError
from internal.domain.suppliers import can_manage_supplier
from internal.domain import User
from internal.dto.supplier import OrganisationR, SupplierC, SupplierR, SupplierTitleR, SupplierU
from pkg.dadata import get_dadata
from internal.interfaces import ITransactional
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


async def list_supplier_titles(
    *,
    repo: SupplierRepoInterface,
) -> list[SupplierTitleR]:
    rows = await repo.list_titles()
    return [SupplierTitleR.model_validate(row) for row in rows]


async def search_organisations(
    *,
    inn: str | None,
    org: str | None,
) -> list[OrganisationR]:
    inn_query = (inn or "").strip()
    org_query = (org or "").strip()
    if not inn_query and not org_query:
        raise ValidationError("Укажите ИНН или название организации")
    try:
        client = get_dadata()
        if inn_query:
            rows = await client.get_organisation_by_inn(inn_query)
        else:
            rows = await client.get_organisation_by_name(org_query)
    except ValidationError:
        raise
    except Exception:
        logger.exception("dadata organisation search failed")
        raise ApplicationError("Не удалось проверить организацию") from None
    return [OrganisationR.model_validate(row) for row in rows]


async def get_supplier(
    *,
    supplier_id: int,
    repo: SupplierRepoInterface,
    user_id: int,
    is_admin: bool = False,
) -> SupplierR:
    row = await repo.get(supplier_id)
    if row is None:
        raise NotFoundError("Supplier not found")
    if not can_manage_supplier(
        supplier_user_id=row.user_id,
        user_id=user_id,
        is_admin=is_admin,
    ):
        raise ForbiddenError("You can only view supplier you own")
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
    transaction: ITransactional,
    *,
    user_id: int,
) -> int:
    payload.phone = User.normalize_phone(payload.phone)
    supplier = await repo.create(
        user_id=user_id,
        **payload.model_dump(),
    )
    await transaction.commit()
    return supplier.id


async def update_supplier(
    supplier_id: int,
    payload: SupplierU,
    repo: SupplierRepoInterface,
    transaction: ITransactional,
    *,
    user_id: int,
    is_admin: bool = False,
) -> int:
    supplier = await repo.get(supplier_id)
    if supplier is None:
        raise NotFoundError("Supplier not found")
    if not can_manage_supplier(
        supplier_user_id=supplier.user_id,
        user_id=user_id,
        is_admin=is_admin,
    ):
        raise ForbiddenError("You can only update supplier you created")
    payload.phone = User.normalize_phone(payload.phone)
    updated = await repo.update(
        supplier_id,
        **payload.model_dump(exclude_unset=True),
    )
    assert updated is not None
    await transaction.commit()
    return updated.id
