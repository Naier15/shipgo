from sqlalchemy.ext.asyncio import AsyncSession

from .base import BaseRepository
from internal.models import Document


class DocumentRepository(BaseRepository[Document]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, Document)