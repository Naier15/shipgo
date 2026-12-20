from internal.core.errors import NotFoundError, ValidationError
from internal.domain.documents import (
    DOCUMENTS_BUCKET,
    FEEDBACK_BUCKET,
    build_feedback_storage_object_name,
    build_storage_object_name,
    extract_document_type,
)
from internal.interfaces import ITransactional, IFileController
from internal.dto.document import DocumentR
from internal.interfaces.documents import (
    DocumentRepoInterface,
    FileInput,
    ServiceRepoInterface,
)


async def get_document(document_id: int, documents: DocumentRepoInterface) -> DocumentR:
    doc = await documents.get(document_id)
    if doc is None:
        raise NotFoundError("Document not found")
    return DocumentR.model_validate(doc)


async def create_document(
    *,
    service_id: int,
    title: str,
    primary: bool,
    file: FileInput,
    services: ServiceRepoInterface,
    documents: DocumentRepoInterface,
    file_controller: IFileController,
    transaction: ITransactional,
) -> int:
    if not file.filename:
        raise ValidationError("File is required")

    service = await services.get(service_id)
    if service is None:
        raise NotFoundError("Service not found")

    try:
        doc_type = extract_document_type(file.filename)
    except ValueError as e:
        raise ValidationError(str(e)) from e
    object_name = build_storage_object_name(service_id, file.filename)
    upload = await file_controller.upload(
        bucket=DOCUMENTS_BUCKET,
        object_name=object_name,
        content=file.content,
        content_type=file.content_type,
    )
    try:
        doc = await documents.create(
            service_id=service_id,
            title=title,
            type=doc_type,
            size=int(upload["size"]),
            primary=primary,
            storage_path=upload["storage_path"],
        )
        await transaction.commit()
        return doc.id
    except Exception:
        await transaction.rollback()
        try:
            await file_controller.delete_by_storage_path(str(upload["storage_path"]))
        except Exception:
            pass
        raise


async def update_document(
    *,
    document_id: int,
    title: str | None,
    primary: bool | None,
    file: FileInput | None,
    documents: DocumentRepoInterface,
    file_controller: IFileController,
    transaction: ITransactional,
) -> int:
    doc = await documents.get(document_id)
    if doc is None:
        raise NotFoundError("Document not found")

    updates: dict[str, object] = {}
    if title is not None:
        updates["title"] = title
    if primary is not None:
        updates["primary"] = primary

    old_storage_path = doc.storage_path
    uploaded_storage_path: str | None = None

    if file is not None:
        if not file.filename:
            raise ValidationError("File name is empty")
        try:
            doc_type = extract_document_type(file.filename)
        except ValueError as e:
            raise ValidationError(str(e)) from e
        if doc.service_id is not None:
            object_name = build_storage_object_name(doc.service_id, file.filename)
            bucket = DOCUMENTS_BUCKET
        elif doc.feedback_id is not None:
            object_name = build_feedback_storage_object_name(doc.feedback_id, file.filename)
            bucket = FEEDBACK_BUCKET
        else:
            raise ValidationError("Document has no service or feedback owner")
        upload = await file_controller.upload(
            bucket=bucket,
            object_name=object_name,
            content=file.content,
            content_type=file.content_type,
        )
        uploaded_storage_path = str(upload["storage_path"])
        updates["type"] = doc_type
        updates["size"] = int(upload["size"])
        updates["storage_path"] = uploaded_storage_path

    if not updates:
        raise ValidationError("Nothing to update")

    try:
        updated = await documents.update(document_id, **updates)
        assert updated is not None
        await transaction.commit()
    except Exception:
        await transaction.rollback()
        if uploaded_storage_path is not None:
            # Компенсация: новая версия файла в MinIO уже есть, но БД не сохранилась.
            try:
                await file_controller.delete_by_storage_path(uploaded_storage_path)
            except Exception:
                pass
        raise

    if uploaded_storage_path is not None:
        # После успешного обновления удаляем старую версию файла.
        try:
            await file_controller.delete_by_storage_path(old_storage_path)
        except Exception:
            pass
    return updated.id


async def delete_document(
    *,
    document_id: int,
    documents: DocumentRepoInterface,
    file_controller: IFileController,
    transaction: ITransactional,
) -> None:
    doc = await documents.get(document_id)
    if doc is None:
        raise NotFoundError("Document not found")

    storage_path = doc.storage_path
    try:
        deleted = await documents.delete(document_id)
        if not deleted:
            raise NotFoundError("Document not found")
        await transaction.commit()
    except Exception:
        await transaction.rollback()
        raise

    try:
        await file_controller.delete_by_storage_path(storage_path)
    except Exception:
        # Файл уже может отсутствовать в хранилище. Блокируем только удаление из БД.
        pass
