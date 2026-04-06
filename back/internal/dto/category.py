from .base import BaseTable


class CategoryR(BaseTable):
    id: int
    title: str

class CategoryCU(BaseTable):
    title: str