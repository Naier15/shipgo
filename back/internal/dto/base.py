from pydantic import BaseModel


class BaseTable(BaseModel):
    model_config = {"from_attributes": True}
