from dataclasses import dataclass
from sqlalchemy.ext.asyncio import AsyncSession

from pkg.minio import Minio
from pkg.elasticsearch import Elastic
from .config import Config


@dataclass
class Context:
    config: Config | None = None
    session: AsyncSession | None = None
    minio: Minio | None = None
    elastic: Elastic | None = None