import io
from fastapi import UploadFile
from minio import Minio


class MinioSetting:
    @classmethod
    def configure(cls, 
        *,
        endpoint: str,
        access_key: str,
        secret_key: str,
        secure: bool = False
    ):
        cls.endpoint=endpoint
        cls.access_key=access_key
        cls.secret_key=secret_key
        cls.secure=secure

class MinioClient:
    def __init__(self):
        self.minio = Minio(
            endpoint=MinioSetting.endpoint,
            access_key=MinioSetting.access_key,
            secret_key=MinioSetting.secret_key,
            secure=MinioSetting.secure,
        )
    
    def check_bucket(self, bucket: str) -> None:
        if not self.minio.bucket_exists(bucket):
            self.minio.make_bucket(bucket)

    # /orders/{id}/files
    async def upload_file(self, bucket: str, order_id: int, file: UploadFile):
        content = await file.read()

        self.minio.put_object(
            bucket,
            f'{order_id}/{file.filename}',
            data=io.BytesIO(content),
            length=len(content),
            content_type=file.content_type,
        )

        return {"status": "ok"}

def get_minio() -> Minio:
    return MinioClient()