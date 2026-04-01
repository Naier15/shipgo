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
    async def upload_file(self, bucket: str, service_id: int, file: UploadFile):
        content = await file.read()

        self.minio.put_object(
            bucket,
            f'{service_id}/{file.filename}',
            data=io.BytesIO(content),
            length=len(content),
            content_type=file.content_type,
        )

        return {"status": "ok"}

def get_minio() -> Minio:
    return Minio()