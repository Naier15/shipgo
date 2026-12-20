from internal.domain.user import User


VISIBLE_FIELD_KEYS = frozenset(
    {
        "title",
        "inn",
        "kpp",
        "orgn",
        "bank_name",
        "bank_account",
        "bik",
        "corr_account",
        "address",
        "phone",
        "director",
        "license",
        "comment",
    }
)

STUB_TITLE = ""


class Supplier:
    def __init__(
        self,
        *,
        user_id: int | None,
        title: str = STUB_TITLE,
        phone: str | None = None,
        visibles: object = None,
    ) -> None:
        self.user_id = user_id
        self.title = title
        self.phone = phone
        self.visibles = visibles

    def is_owner(self, user_id: int) -> bool:
        """Источник: internal/domain/suppliers.py, is_owner."""
        return self.user_id is not None and self.user_id == user_id

    def can_manage(self, user_id: int, is_admin: bool = False) -> bool:
        """Источник: internal/domain/suppliers.py, can_manage_supplier.
        Вызывается из internal/usecases/suppliers.py, get_supplier и update_supplier.
        """
        if is_admin:
            return True
        return self.is_owner(user_id)

    def is_stub(self) -> bool:
        """Источник: internal/usecases/suppliers.py, ensure_supplier_for_user.
        Черновик при регистрации создаётся с пустым title.
        """
        return self.title == STUB_TITLE

    @staticmethod
    def sanitize_visibles(value: object) -> list[str] | None:
        if value is None:
            return None
        if not isinstance(value, list):
            return []
        out: list[str] = []
        seen: set[str] = set()
        for item in value:
            if isinstance(item, str) and item in VISIBLE_FIELD_KEYS and item not in seen:
                seen.add(item)
                out.append(item)
        return out
