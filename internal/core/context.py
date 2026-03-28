from dataclasses import dataclass
from sqlalchemy.ext.asyncio import AsyncSession

from .config import Config


@dataclass
class Context:
    config: Config | None
    session: AsyncSession | None