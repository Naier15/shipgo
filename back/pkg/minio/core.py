from contextlib import asynccontextmanager
from time import perf_counter
from typing import ClassVar

import aioboto3
from botocore.config import Config
from botocore.exceptions import ClientError
from fastapi import UploadFile

from pkg.metrics import observe_minio_operation_seconds, record_minio_error


@asynccontextmanager
async def _minio_operation(operation: str):
    t0 = perf_counter()
    try:
        yield
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "ClientError")
        record_minio_error(operation, str(code))
        raise
    except Exception as exc:
        record_minio_error(operation, type(exc).__name__)
        raise
    finally:
        observe_minio_operation_seconds(operation, perf_counter() - t0)


class Minio:
    """
    S3-совместимое хранилище (MinIO) через aioboto3.
    Имя класса оставлено для совместимости с существующими импортами.
    """

    _session: ClassVar[aioboto3.Session | None] = None
    _endpoint: ClassVar[str] = ""
    _access_key: ClassVar[str] = ""
    _secret_key: ClassVar[str] = ""
    _secure: ClassVar[bool] = False

    @classmethod
    def configure(
        cls,
        *,
        endpoint: str,
        access_key: str,
        secret_key: str,
        secure: bool = False,
    ) -> None:
        cls._endpoint = endpoint
        cls._access_key = access_key
        cls._secret_key = secret_key
        cls._secure = secure
        cls._session = aioboto3.Session()

    @classmethod
    def _endpoint_url(cls) -> str:
        if cls._endpoint.startswith("http://") or cls._endpoint.startswith("https://"):
            return cls._endpoint
        scheme = "https" if cls._secure else "http"
        return f"{scheme}://{cls._endpoint}"

    def _client_kwargs(self) -> dict[str, object]:
        if self._session is None:
            raise RuntimeError("MinIO/S3 is not configured. Call Minio.configure() on startup.")
        return {
            "service_name": "s3",
            "endpoint_url": self._endpoint_url(),
            "aws_access_key_id": self._access_key,
            "aws_secret_access_key": self._secret_key,
            "region_name": "us-east-1",
            "config": Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
            ),
        }

    async def check_bucket(self, bucket: str) -> None:
        session = self._session
        if session is None:
            raise RuntimeError("MinIO/S3 is not configured. Call Minio.configure() on startup.")
        async with _minio_operation("check_bucket"):
            async with session.client(**self._client_kwargs()) as s3:
                try:
                    await s3.head_bucket(Bucket=bucket)
                except ClientError as e:
                    code = e.response.get("Error", {}).get("Code", "")
                    if code in ("404", "NoSuchBucket", "NotFound"):
                        await s3.create_bucket(Bucket=bucket)
                    else:
                        raise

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
        session = self._session
        if session is None:
            raise RuntimeError("MinIO/S3 is not configured. Call Minio.configure() on startup.")
        async with _minio_operation("upload_file"):
            async with session.client(**self._client_kwargs()) as s3:
                await s3.put_object(
                    Bucket=bucket,
                    Key=target_object,
                    Body=content,
                    ContentType=file.content_type or "application/octet-stream",
                )

        return {
            "status": "ok",
            "storage_path": f"{bucket}/{target_object}",
            "size": len(content),
            "content_type": file.content_type or "",
        }

    async def put_object(
        self,
        *,
        bucket: str,
        key: str,
        body: bytes,
        content_type: str | None = None,
    ) -> dict[str, str | int]:
        """Загрузка произвольного объекта по bucket и ключу (без префикса service_id)."""
        session = self._session
        if session is None:
            raise RuntimeError("MinIO/S3 is not configured. Call Minio.configure() on startup.")
        async with _minio_operation("put_object"):
            async with session.client(**self._client_kwargs()) as s3:
                await s3.put_object(
                    Bucket=bucket,
                    Key=key,
                    Body=body,
                    ContentType=content_type or "application/octet-stream",
                )
        return {
            "status": "ok",
            "storage_path": f"{bucket}/{key}",
            "size": len(body),
            "content_type": content_type or "",
        }

    async def delete_object(self, bucket: str, object_name: str) -> None:
        session = self._session
        if session is None:
            raise RuntimeError("MinIO/S3 is not configured. Call Minio.configure() on startup.")
        async with _minio_operation("delete_object"):
            async with session.client(**self._client_kwargs()) as s3:
                await s3.delete_object(Bucket=bucket, Key=object_name)

    async def delete_by_storage_path(self, storage_path: str) -> None:
        parts = storage_path.split("/", 1)
        if len(parts) != 2:
            raise ValueError("Invalid storage_path format. Expected '<bucket>/<object_name>'.")
        bucket, object_name = parts
        await self.delete_object(bucket, object_name)

    async def get_file(self, storage_path: str) -> tuple[bytes, str | None]:
        parts = storage_path.split("/", 1)
        if len(parts) != 2:
            raise ValueError("Invalid storage_path format. Expected '<bucket>/<object_name>'.")
        bucket, object_name = parts
        session = self._session
        if session is None:
            raise RuntimeError("MinIO/S3 is not configured. Call Minio.configure() on startup.")
        async with _minio_operation("get_object"):
            async with session.client(**self._client_kwargs()) as s3:
                resp = await s3.get_object(Bucket=bucket, Key=object_name)
                body = resp["Body"]
                data = await body.read()
                content_type = resp.get("ContentType")
                return data, content_type


def get_minio(
    endpoint: str | None = None,
    access_key: str | None = None, 
    secret_key: str | None = None,
    secure: bool = False,
) -> Minio:
    if not (Minio._endpoint and Minio._access_key and Minio._secret_key):
        if not endpoint:
            raise RuntimeError("Minio is not configured. endpoint parameter is required.")

        if not access_key:
            raise RuntimeError("Minio is not configured. access_key parameter is required.")

        if not secret_key:
            raise RuntimeError("Minio is not configured. secret_key parameter is required.")
    
        Minio.configure(
            endpoint=endpoint,
            access_key=access_key,
            secret_key=secret_key,
            secure=secure
        )
    return Minio()


async def get_file(storage_path: str) -> tuple[bytes, str | None]:
    return await get_minio().get_file(storage_path)
