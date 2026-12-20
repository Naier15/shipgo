from typing import Protocol

from .base import ICRUD


class ICategory(Protocol):
    id: int

class ICategoryRepository(ICRUD[ICategory], Protocol):
    pass