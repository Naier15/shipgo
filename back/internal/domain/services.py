def resolve_filter_category_ids(
    *,
    category_id: int | None,
    category_ids: list[int] | None,
) -> list[int] | None:
    if category_ids is not None:
        return category_ids
    if category_id is not None:
        return [category_id]
    return None


def can_archive_service(*, created_by_user_id: int | None, user_id: int) -> bool:
    return created_by_user_id is not None and created_by_user_id == user_id
