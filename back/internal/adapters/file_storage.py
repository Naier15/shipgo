import logging

from internal.core.errors import StorageUnavailableError, ValidationError
from internal.interfaces.documents import FileStorageInterface
from pkg.minio import Minio
from pkg.minio.errors import is_storage_unavailable

logger = logging.getLogger(__name__)


class MinioFileStorage(FileStorageInterface):
    def __init__(self, minio: Minio):
        self._minio = minio

    async def get(self, storage_path: str) -> tuple[bytes, str | None]:
        return await self._run_storage(self._minio.get_file(storage_path))

    async def upload(
        self,
        *,
        bucket: str,
        object_name: str,
        content: bytes,
        content_type: str | None,
    ) -> dict[str, str | int]:
        """object_name — полный ключ объекта внутри bucket (например \"42/uuid_file.pdf\")."""
        return await self._run_storage(
            self._minio.put_object(
                bucket=bucket,
                key=object_name,
                body=content,
                content_type=content_type,
            )
        )

    async def delete_by_storage_path(self, storage_path: str) -> None:
        await self._run_storage(self._minio.delete_by_storage_path(storage_path))

    @staticmethod
    async def _run_storage(awaitable):
        try:
            return await awaitable
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc
        except Exception as exc:
            if is_storage_unavailable(exc):
                logger.warning("storage unavailable: %s", exc)
                raise StorageUnavailableError("Storage is temporarily unavailable") from exc
            raise
