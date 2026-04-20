import os
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.document import Document as DocumentAdapter
from internal.adapters.service import Service as ServiceAdapter
from internal.core.context import Context
from internal.dto.document import DocumentR


ALLOWED_DOCUMENT_TYPES = {"png", "jpg", "pdf"}
DOCUMENTS_BUCKET = "services"


def _extract_document_type(filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower().lstrip(".")
    if ext == "jpeg":
        ext = "jpg"
    if ext not in ALLOWED_DOCUMENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Document type not allowed",
        )
    return ext


async def get_document(document_id: int, session: AsyncSession) -> DocumentR:
    doc = await DocumentAdapter(session).get(document_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return DocumentR.model_validate(doc)


async def create_document(
    *,
    service_id: int,
    title: str,
    primary: bool,
    file: UploadFile,
    context: Context
) -> int:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="File is required")

    service = await ServiceAdapter(context.session).get(service_id)
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")

    doc_type = _extract_document_type(file.filename)
    safe_name = os.path.basename(file.filename)
    object_name = f"{service_id}/{uuid4().hex}_{safe_name}"
    upload = await context.minio.upload_file(
        DOCUMENTS_BUCKET,
        service_id,
        file,
        object_name=object_name,
    )
    try:
        doc = await DocumentAdapter(context.session).create(
            service_id=service_id,
            title=title,
            type=doc_type,
            size=int(upload["size"]),
            primary=primary,
            storage_path=upload["storage_path"],
        )
        await context.session.commit()
        return doc.id
    except Exception:
        await context.session.rollback()
        try:
            await context.minio.delete_by_storage_path(str(upload["storage_path"]))
        except Exception:
            pass
        raise


async def update_document(
    *,
    document_id: int,
    title: str | None,
    primary: bool | None,
    file: UploadFile | None,
    context: Context
) -> int:
    doc_repo = DocumentAdapter(context.session)
    doc = await doc_repo.get(document_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    updates: dict[str, object] = {}
    if title is not None:
        updates["title"] = title
    if primary is not None:
        updates["primary"] = primary

    old_storage_path = doc.storage_path
    uploaded_storage_path: str | None = None

    if file is not None:
        if not file.filename:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="File name is empty")
        doc_type = _extract_document_type(file.filename)
        safe_name = os.path.basename(file.filename)
        object_name = f"{doc.service_id}/{uuid4().hex}_{safe_name}"
        upload = await context.minio.upload_file(
            DOCUMENTS_BUCKET,
            doc.service_id,
            file,
            object_name=object_name,
        )
        uploaded_storage_path = str(upload["storage_path"])
        updates["type"] = doc_type
        updates["size"] = int(upload["size"])
        updates["storage_path"] = uploaded_storage_path

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Nothing to update",
        )

    try:
        updated = await doc_repo.update(document_id, **updates)
        assert updated is not None
        await context.session.commit()
    except Exception:
        await context.session.rollback()
        if uploaded_storage_path is not None:
            # Компенсация: новая версия файла в MinIO уже есть, но БД не сохранилась.
            try:
                await context.minio.delete_by_storage_path(uploaded_storage_path)
            except Exception:
                pass
        raise

    if uploaded_storage_path is not None:
        # После успешного обновления удаляем старую версию файла.
        try:
            await context.minio.delete_by_storage_path(old_storage_path)
        except Exception:
            pass
    return updated.id


async def delete_document(
    *,
    document_id: int,
    context: Context
) -> None:
    doc_repo = DocumentAdapter(context.session)
    doc = await doc_repo.get(document_id)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    storage_path = doc.storage_path
    try:
        deleted = await doc_repo.delete(document_id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
        await context.session.commit()
    except Exception:
        await context.session.rollback()
        raise

    try:
        await context.minio.delete_by_storage_path(storage_path)
    except Exception:
        # Файл уже может отсутствовать в хранилище. Блокируем только удаление из БД.
        pass
