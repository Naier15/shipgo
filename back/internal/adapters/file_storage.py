from internal.interfaces.documents import FileStorageInterface
from pkg.minio import Minio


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
        return await self._minio.put_object(
            bucket=bucket,
            key=object_name,
            body=content,
            content_type=content_type,
        )

    async def delete_by_storage_path(self, storage_path: str) -> None:
        await self._minio.delete_by_storage_path(storage_path)
