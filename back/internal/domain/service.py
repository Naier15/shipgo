from datetime import datetime


class Service:
    def __init__(
        self,
        *,
        supplier_user_id: int | None,
        archive: datetime | None = None,
        category_id: int | None = None,
    ) -> None:
        self.supplier_user_id = supplier_user_id
        self.archive = archive
        self.category_id = category_id

    def is_owner(self, user_id: int) -> bool:
        """Источник: internal/usecases/services.py, can_archive_service.
        То же условие, что internal/domain/suppliers.py, is_owner.
        """
        return self.supplier_user_id is not None and self.supplier_user_id == user_id

    def is_active(self) -> bool:
        """Источник: internal/adapters/service.py, get_with_relations и get_some
        (в выборку попадают строки с archive IS NULL);
        internal/usecases/service_stats.py, fetch_service_stats;
        internal/usecases/services.py, archive_service (архив — это момент времени).
        """
        return self.archive is None

    def can_archive(self, user_id: int) -> bool:
        """Источник: internal/usecases/services.py, archive_service."""
        return self.is_owner(user_id)

    def matches_categories(self, category_ids: list[int] | None) -> bool:
        """Источник: internal/usecases/services.py, search_services.
        Без списка категорий услуга остаётся в выдаче.
        """
        if category_ids is None:
            return True
        return self.category_id in category_ids

    @staticmethod
    def can_assign_supplier(*, requested_supplier_id: int | None, is_admin: bool) -> bool:
        """Источник: internal/usecases/services.py, create_service.
        Исполнителя в запросе может указать только администратор.
        """
        if requested_supplier_id is None:
            return True
        return is_admin

    @staticmethod
    def filter_category_ids(
        category_id: int | None,
        category_ids: list[int] | None,
    ) -> list[int] | None:
        """Источник: internal/usecases/services.py, get_services
        и internal/adapters/service.py, get_some.
        Переданный список важнее одиночного id, в том числе пустой.
        Пустой список в адаптере даёт пустую выдачу. Оба аргумента пустые — фильтра нет.
        """
        if category_ids is not None:
            return category_ids
        if category_id is not None:
            return [category_id]
        return None
