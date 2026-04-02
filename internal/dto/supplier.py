from .base import BaseTable


class SupplierR(BaseTable):
    id: int
    title: str
    inn: str | None = None
    phone: str | None = None