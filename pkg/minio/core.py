import io
from fastapi import UploadFile
from minio import Minio as MINIO


class Minio:
    @classmethod
    def configure(
        cls,
        *,
        endpoint: str,
        access_key: str,
        secret_key: str,
        secure: bool = False
    ) -> None:
        cls.endpoint=endpoint
        cls.access_key=access_key
        cls.secret_key=secret_key
        cls.secure=secure

    def __init__(self):
        self.minio = MINIO(
            endpoint=self.endpoint,
            access_key=self.access_key,
            secret_key=self.secret_key,
            secure=self.secure,
        )
    
    def check_bucket(self, bucket: str) -> None:
        if not self.minio.bucket_exists(bucket):
            self.minio.make_bucket(bucket)

    # /services/{id}/files
    async def upload_file(
        self,
        bucket: str,
        service_id: int,
        file: UploadFile,
        *,
        object_name: str | None = None,
    ) -> dict[str, str | int]:
        content = await file.read()
        target_object = object_name or f"{service_id}/{file.filename}"

        self.minio.put_object(
            bucket,
            target_object,
            data=io.BytesIO(content),
            length=len(content),
            content_type=file.content_type,
        )

        return {
            "status": "ok",
            "storage_path": f"{bucket}/{target_object}",
            "size": len(content),
            "content_type": file.content_type or "",
        }

    def delete_object(self, bucket: str, object_name: str) -> None:
        self.minio.remove_object(bucket, object_name)

    def delete_by_storage_path(self, storage_path: str) -> None:
        parts = storage_path.split("/", 1)
        if len(parts) != 2:
            raise ValueError("Invalid storage_path format. Expected '<bucket>/<object_name>'.")
        bucket, object_name = parts
        self.delete_object(bucket, object_name)

def get_minio() -> Minio:
    return Minio()