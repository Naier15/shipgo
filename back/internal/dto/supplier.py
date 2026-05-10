from datetime import datetime
from .base import BaseTable


class SupplierR(BaseTable):
    id: int
    created_at: datetime
    user_id: int | None = None
    title: str
    inn: str | None = None
    kpp: str | None = None
    orgn: str | None = None
    bank_name: str | None = None
    bank_account: str | None = None
    bik: str | None = None
    corr_account: str | None = None
    address: str | None = None
    phone: str | None = None
    director: str | None = None
    comment: str | None = None


class SupplierC(BaseTable):
    title: str
    inn: str | None = None
    kpp: str | None = None
    orgn: str | None = None
    bank_name: str | None = None
    bank_account: str | None = None
    bik: str | None = None
    corr_account: str | None = None
    address: str | None = None
    phone: str | None = None
    director: str | None = None
    comment: str | None = None


class SupplierU(BaseTable):
    title: str | None = None
    inn: str | None = None
    kpp: str | None = None
    orgn: str | None = None
    bank_name: str | None = None
    bank_account: str | None = None
    bik: str | None = None
    corr_account: str | None = None
    address: str | None = None
    phone: str | None = None
    director: str | None = None
    comment: str | None = None
