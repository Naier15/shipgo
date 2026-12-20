from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.base import BaseRepository
from internal.models.document import Document as DocumentModel


class Document(BaseRepository[DocumentModel]):
    def __init__(self, session: AsyncSession):
        super().__init__(session, DocumentModel)