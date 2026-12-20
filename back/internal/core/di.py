from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters import CategoryRepository
from internal.adapters.document import Document as DocumentAdapter
from internal.adapters.feedback import FeedbackRepository as FeedbackRepoAdapter
from internal.adapters.file_storage import MinioFileStorage
from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from internal.adapters.session import Session as SessionAdapter
from internal.adapters.supplier import Supplier as SupplierAdapter
from internal.adapters.user import User as UserAdapter
from internal.domain.auth import DefaultPasswordHasher, JwtTokenService
from internal.utils import UtcClock
from pkg.elasticsearch import Elastic, get_elastic
from pkg.minio import Minio, get_minio
from pkg.postgres import get_session


# Services adapter
def get_service_repo(session: AsyncSession = Depends(get_session)) -> ServiceAdapter:
    return ServiceAdapter(session)

# Document adapter
def get_document_repo(session: AsyncSession = Depends(get_session)) -> DocumentAdapter:
    return DocumentAdapter(session)

# Feedback adapter
def get_feedback_repo(session: AsyncSession = Depends(get_session)) -> FeedbackRepoAdapter:
    return FeedbackRepoAdapter(session)

# Supplier adapter
def get_supplier_repo(session: AsyncSession = Depends(get_session)) -> SupplierAdapter:
    return SupplierAdapter(session)

# User adapter
def get_user_repo(session: AsyncSession = Depends(get_session)) -> UserAdapter:
    return UserAdapter(session)

# Session adapter
def get_session_repo(session: AsyncSession = Depends(get_session)) -> SessionAdapter:
    return SessionAdapter(session)

# Category repository
def get_category_repo(session: AsyncSession = Depends(get_session)) -> CategoryRepository:
    return CategoryRepository(session)

# 
def get_search_service(elastic: Elastic = Depends(get_elastic)) -> SearchAdapter:
    return SearchAdapter(elastic)


def get_file_storage(minio: Minio = Depends(get_minio)) -> MinioFileStorage:
    return MinioFileStorage(minio)


def get_password_hasher() -> DefaultPasswordHasher:
    return DefaultPasswordHasher()


def get_clock() -> UtcClock:
    return UtcClock()


def get_token_service(request: Request) -> JwtTokenService:
    return JwtTokenService(request.app.state.config)
