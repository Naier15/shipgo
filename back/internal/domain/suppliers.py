from internal.utils import format_phone


def normalize_phone(phone: str | None) -> str | None:
    return format_phone(phone)


def is_owner(*, supplier_user_id: int | None, user_id: int) -> bool:
    return supplier_user_id is not None and supplier_user_id == user_id
