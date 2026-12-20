from typing import Protocol

from .base import ICRUD


class IFeedback(Protocol):
    id: int

class IFeedbackRepository(ICRUD[IFeedback], Protocol):
    pass