from pydantic import BaseModel, Field
from datetime import datetime


class BaseTable(BaseModel):
    model_config = {"from_attributes": True}

class CategoryR(BaseTable):
    id: int
    title: str

class CategoryCU(BaseTable):
    title: str

class SupplierR(BaseTable):
    id: int
    title: str
    inn: str | None = None
    phone: str | None = None

class DocumentOutput(BaseTable):
    id: int
    title: str
    type: str
    size: int
    primary: bool
    storage_path: str
    created_at: datetime
    updated_at: datetime

class ServiceR(BaseTable):
    id: int
    title: str
    description: str | None = None
    supplier: SupplierR
    category: CategoryR
    documents: list[DocumentOutput] = Field(default_factory=list)

class DocumentCreate(BaseTable):
    title: str
    type: str
    size: int
    primary: bool = False
    storage_path: str

class ServiceCreate(BaseTable):
    title: str
    description: str | None = None
    supplier_id: int
    category_id: int

class ServiceUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    supplier_id: int | None = None
    category_id: int | None = None