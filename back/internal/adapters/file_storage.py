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
        bucket_name, _, object_key = object_name.partition("/")
        if not _:
            raise ValueError("object_name must include service_id prefix")
        service_id = int(bucket_name)

        class _InMemoryFile:
            filename = object_key

            def __init__(self, data: bytes, media: str | None):
                self.content_type = media
                self._data = data

            async def read(self) -> bytes:
                return self._data

        upload_file = _InMemoryFile(content, content_type)
        return await self._minio.upload_file(
            bucket,
            service_id,
            upload_file,
            object_name=object_name,
        )

    async def delete_by_storage_path(self, storage_path: str) -> None:
        await self._minio.delete_by_storage_path(storage_path)
