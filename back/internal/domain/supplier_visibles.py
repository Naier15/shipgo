SUPPLIER_VISIBLE_FIELD_KEYS = frozenset(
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


def sanitize_visibles_list(value: object) -> list[str] | None:
    """Уникальные допустимые ключи полей исполнителя в порядке появления."""
    if value is None:
        return None
    if not isinstance(value, list):
        return []
    out: list[str] = []
    seen: set[str] = set()
    for item in value:
        if isinstance(item, str) and item in SUPPLIER_VISIBLE_FIELD_KEYS and item not in seen:
            seen.add(item)
            out.append(item)
    return out
