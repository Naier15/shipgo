from datetime import datetime
from .base import BaseTable


class DocumentR(BaseTable):
    id: int
    title: str
    type: str
    size: int
    primary: bool
    storage_path: str
    created_at: datetime
    updated_at: datetime