import logging

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import get_document_repo, get_file_storage, get_service_repo
from internal.dto.document import DocumentR
from internal.interfaces.documents import DocumentRepoInterface, FileInput, FileStorageInterface, ServiceRepoInterface
from internal.middleware.auth import require_access_token
from internal.core.errors import StorageUnavailableError, ValidationError
from internal.usecases.documents import create_document, delete_document, get_document, update_document
from pkg.minio import get_file
from pkg.minio.errors import is_storage_unavailable
from pkg.postgres import get_session

logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/documents",
    tags=["Documents"],
)

@router_v1.get("/files", status_code=status.HTTP_200_OK)
async def get_file_(
    storage_path: str
) -> Response:
    try:
        data, content_type = await get_file(storage_path)
    except ValueError as exc:
        raise ValidationError(str(exc)) from exc
    except Exception as exc:
        if is_storage_unavailable(exc):
            logger.warning("storage unavailable while reading file: %s", exc)
            raise StorageUnavailableError("Storage is temporarily unavailable") from exc
        raise
    return Response(
        content=data,
        media_type=content_type or "application/octet-stream",
    )


@router_v1.get("/{document_id}", response_model=DocumentR, status_code=status.HTTP_200_OK)
async def get_document_(
    document_id: int,
    documents: DocumentRepoInterface = Depends(get_document_repo),
) -> DocumentR:
    return await get_document(document_id, documents)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_document_(
    service_id: int = Form(...),
    title: str = Form(...),
    primary: bool = Form(False),
    file: UploadFile = File(...),
    services: ServiceRepoInterface = Depends(get_service_repo),
    documents: DocumentRepoInterface = Depends(get_document_repo),
    storage: FileStorageInterface = Depends(get_file_storage),
    session: AsyncSession = Depends(get_session),
    payload: dict = Depends(require_access_token)
) -> int:
    content = await file.read()
    return await create_document(
        service_id=service_id,
        title=title,
        primary=primary,
        file=FileInput(
            filename=file.filename or "",
            content_type=file.content_type,
            content=content,
        ),
        services=services,
        documents=documents,
        storage=storage,
        uow=session,
    )


@router_v1.put("/{document_id}", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_document_(
    document_id: int,
    title: str | None = Form(None),
    primary: bool | None = Form(None),
    file: UploadFile | None = File(None),
    documents: DocumentRepoInterface = Depends(get_document_repo),
    storage: FileStorageInterface = Depends(get_file_storage),
    session: AsyncSession = Depends(get_session),
    payload: dict = Depends(require_access_token)
) -> int:
    input_file: FileInput | None = None
    if file is not None:
        input_file = FileInput(
            filename=file.filename or "",
            content_type=file.content_type,
            content=await file.read(),
        )
    return await update_document(
        document_id=document_id,
        title=title,
        primary=primary,
        file=input_file,
        documents=documents,
        storage=storage,
        uow=session,
    )


@router_v1.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document_(
    document_id: int,
    documents: DocumentRepoInterface = Depends(get_document_repo),
    storage: FileStorageInterface = Depends(get_file_storage),
    session: AsyncSession = Depends(get_session),
    payload: dict = Depends(require_access_token)
) -> None:
    await delete_document(
        document_id=document_id,
        documents=documents,
        storage=storage,
        uow=session,
    )
