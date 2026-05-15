from internal.core.errors import StorageUnavailableError
from internal.interfaces.documents import FileStorageInterface
from pkg.minio import Minio
from pkg.minio.errors import is_storage_unavailable


class MinioFileStorage(FileStorageInterface):
    def __init__(self, minio: Minio):
        self._minio = minio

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
        except Exception as exc:
            if is_storage_unavailable(exc):
                raise StorageUnavailableError("Storage is temporarily unavailable") from exc
            raise
