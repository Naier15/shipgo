import logging

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.dto.document import DocumentR
from internal.usecases.documents import create_document, get_document, update_document
from pkg.minio import Minio, get_minio
from pkg.postgres import get_session

logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/documents",
    tags=["Documents"],
)


@router_v1.get("/{document_id}", response_model=DocumentR, status_code=status.HTTP_200_OK)
async def get_document_(
    document_id: int,
    session: AsyncSession = Depends(get_session),
) -> DocumentR:
    return await get_document(document_id, session)


@router_v1.post("", response_model=int, status_code=status.HTTP_201_CREATED)
async def create_document_(
    service_id: int = Form(...),
    title: str = Form(...),
    primary: bool = Form(False),
    file: UploadFile = File(...),
    session: AsyncSession = Depends(get_session),
    minio: Minio = Depends(get_minio),
) -> int:
    return await create_document(
        service_id=service_id,
        title=title,
        primary=primary,
        file=file,
        session=session,
        minio=minio,
    )


@router_v1.put("/{document_id}", response_model=int, status_code=status.HTTP_202_ACCEPTED)
async def update_document_(
    document_id: int,
    title: str | None = Form(None),
    primary: bool | None = Form(None),
    file: UploadFile | None = File(None),
    session: AsyncSession = Depends(get_session),
    minio: Minio = Depends(get_minio),
) -> int:
    return await update_document(
        document_id=document_id,
        title=title,
        primary=primary,
        file=file,
        session=session,
        minio=minio,
    )
