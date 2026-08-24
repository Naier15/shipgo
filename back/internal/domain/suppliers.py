from internal.utils import format_phone


def normalize_phone(phone: str | None) -> str | None:
    return format_phone(phone)


def is_owner(*, supplier_user_id: int | None, user_id: int) -> bool:
    return supplier_user_id is not None and supplier_user_id == user_id


def can_manage_supplier(
    *,
    supplier_user_id: int | None,
    user_id: int,
    is_admin: bool = False,
) -> bool:
    if is_admin:
        return True
    return is_owner(supplier_user_id=supplier_user_id, user_id=user_id)
