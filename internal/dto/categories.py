from pydantic import BaseModel


class CategoryOutput(BaseModel):
    id: int
    title: str

    model_config = {"from_attributes": True}
