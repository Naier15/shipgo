from dataclasses import dataclass
from fastapi import Depends, UploadFile
import io
from minio import Minio
from functools import lru_cache


@dataclass
class MinioConfig:
    url: str
    access_key: str
    secret_key: str
    secure: bool = True

@lru_cache
def get_minio_client(cfg: MinioConfig):
    return Minio(
        cfg.url,
        cfg.access_key,
        cfg.secret_key,
        cfg.secure
    )

# Проверка наличия бакета
def check_bucket(bucket, minio = Depends(get_minio_client)):
    if not minio.bucket_exists(bucket):
        minio.make_bucket(bucket)

# /orders/{id}/files
async def upload_file(bucket: str, order_id: int, file: UploadFile, minio=Depends(get_minio_client)):
    content = await file.read()

    minio.put_object(
        bucket,
        f'{order_id}/{file.filename}',
        data=io.BytesIO(content),
        length=len(content),
        content_type=file.content_type,
    )

    return {"status": "ok"}