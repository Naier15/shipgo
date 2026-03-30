from pydantic import BaseModel
from datetime import datetime


class CategoryOutput(BaseModel):
    id: int
    title: str

    model_config = {"from_attributes": True}


class SupplierOutput(BaseModel):
    id: int
    title: str
    inn: str | None = None
    phone: str | None = None

    model_config = {"from_attributes": True}


class DocumentOutput(BaseModel):
    id: int
    title: str
    type: str
    size: int
    primary: bool
    storage_path: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class OrderOutput(BaseModel):
    id: int
    title: str
    description: str | None = None
    supplier: SupplierOutput
    category: CategoryOutput
    documents: list[DocumentOutput]

    model_config = {"from_attributes": True}
