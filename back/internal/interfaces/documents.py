from dataclasses import dataclass
from typing import Protocol

from .base import ICRUD


@dataclass(slots=True)
class IFile:
    filename: str
    content_type: str | None
    content: bytes

class IDocument(Protocol):
    id: int
    service_id: int | None
    feedback_id: int | None
    storage_path: str

class IDocumentRepository(ICRUD[IDocument], Protocol):
    pass

class IFileController(Protocol):
    async def get(self, storage_path: str) -> tuple[bytes, str | None]: ...
    async def upload(
        self,
        *,
        bucket: str,
        object_name: str,
        content: bytes,
        content_type: str | None,
    ) -> dict[str, str | int]: ...
    async def drop(self, storage_path: str) -> None: ...
