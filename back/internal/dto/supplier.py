from datetime import datetime

from pydantic import field_validator

from internal.domain.supplier_visibles import sanitize_visibles_list

from .base import BaseTable


class OrganisationR(BaseTable):
    title: str | None = None
    inn: str | None = None
    kpp: str | None = None
    orgn: str | None = None
    address: str | None = None
    phone: str | None = None


class SupplierTitleR(BaseTable):
    id: int
    title: str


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
    license: str | None = None
    comment: str | None = None
    visibles: list[str] | None = None

    @field_validator("visibles", mode="before")
    @classmethod
    def _validate_visibles_r(cls, value: object) -> list[str] | None:
        return sanitize_visibles_list(value)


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
    license: str | None = None
    comment: str | None = None
    visibles: list[str] | None = None

    @field_validator("visibles", mode="before")
    @classmethod
    def _validate_visibles_c(cls, value: object) -> list[str] | None:
        return sanitize_visibles_list(value)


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
    license: str | None = None
    comment: str | None = None
    visibles: list[str] | None = None

    @field_validator("visibles", mode="before")
    @classmethod
    def _validate_visibles_u(cls, value: object) -> list[str] | None:
        return sanitize_visibles_list(value)
