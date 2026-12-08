from dataclasses import dataclass
from typing import Protocol


@dataclass(slots=True)
class FileInput:
    filename: str
    content_type: str | None
    content: bytes


class DocumentEntityInterface(Protocol):
    id: int
    service_id: int | None
    feedback_id: int | None
    storage_path: str


class ServiceEntityInterface(Protocol):
    id: int


class DocumentRepoInterface(Protocol):
    async def get(self, id: int) -> DocumentEntityInterface | None: ...
    async def create(self, **kwargs) -> DocumentEntityInterface: ...
    async def update(self, id: int, **kwargs) -> DocumentEntityInterface: ...
    async def delete(self, id: int) -> bool: ...


class ServiceRepoInterface(Protocol):
    async def get(self, id: int) -> ServiceEntityInterface | None: ...


class FileStorageInterface(Protocol):
    async def get(self, storage_path: str) -> tuple[bytes, str | None]: ...
    async def upload(
        self,
        *,
        bucket: str,
        object_name: str,
        content: bytes,
        content_type: str | None,
    ) -> dict[str, str | int]: ...
    async def delete_by_storage_path(self, storage_path: str) -> None: ...
