from datetime import datetime
from pydantic import Field

from .base import BaseTable
from .supplier import SupplierR
from .category import CategoryR
from .document import DocumentR


class ServiceR(BaseTable):
    id: int
    created_at: datetime
    archive: datetime | None = None
    title: str
    description: str | None = None
    supplier: SupplierR
    category: CategoryR
    documents: list[DocumentR] = Field(default_factory=list)


class ServiceC(BaseTable):
    title: str
    description: str | None = None
    category_id: int
    supplier_id: int | None = None


class ServiceU(BaseTable):
    title: str | None = None
    description: str | None = None
    supplier_id: int | None = None
    category_id: int | None = None