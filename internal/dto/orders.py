from pydantic import BaseModel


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


class OrderOutput(BaseModel):
    id: int
    title: str
    description: str | None = None
    photos_id: list[str] | None = None
    supplier: SupplierOutput
    category: CategoryOutput

    model_config = {"from_attributes": True}
