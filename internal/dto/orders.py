from pydantic import BaseModel
from datetime import datetime


class BaseSchema(BaseModel):
    model_config = {"from_attributes": True}

class CategoryOutput(BaseSchema):
    id: int
    title: str


class SupplierOutput(BaseSchema):
    id: int
    title: str
    inn: str | None = None
    phone: str | None = None


class DocumentOutput(BaseSchema):
    id: int
    title: str
    type: str
    size: int
    primary: bool
    storage_path: str
    created_at: datetime
    updated_at: datetime


class OrderOutput(BaseSchema):
    id: int
    title: str
    description: str | None = None
    supplier: SupplierOutput
    category: CategoryOutput
    documents: list[DocumentOutput]
