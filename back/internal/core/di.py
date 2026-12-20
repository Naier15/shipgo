from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from internal.repositories import \
    CategoryRepository, \
    DocumentRepository, \
    SessionRepository, \
    ServiceRepository, \
    FeedbackRepository, \
    SupplierRepository, \
    UserRepository
from internal.controllers import \
    FileController, \
    SearchController
from internal.domain.auth import DefaultPasswordHasher, JwtTokenService
from pkg.elasticsearch import Elastic, get_elastic
from pkg.minio import Minio, get_minio
from pkg.postgres import get_session


# Repositories
def get_service_repo(session: AsyncSession = Depends(get_session)) -> ServiceRepository:
    return ServiceRepository(session)

def get_document_repo(session: AsyncSession = Depends(get_session)) -> DocumentRepository:
    return DocumentRepository(session)

def get_feedback_repo(session: AsyncSession = Depends(get_session)) -> FeedbackRepository:
    return FeedbackRepository(session)

def get_supplier_repo(session: AsyncSession = Depends(get_session)) -> SupplierRepository:
    return SupplierRepository(session)

def get_user_repo(session: AsyncSession = Depends(get_session)) -> UserRepository:
    return UserRepository(session)

def get_session_repo(session: AsyncSession = Depends(get_session)) -> SessionRepository:
    return SessionRepository(session)

def get_category_repo(session: AsyncSession = Depends(get_session)) -> CategoryRepository:
    return CategoryRepository(session)


# Controllers
def get_search(elastic: Elastic = Depends(get_elastic)) -> SearchController:
    return SearchController(elastic)

def get_file_storage(minio: Minio = Depends(get_minio)) -> FileController:
    return FileController(minio)


# TODO: Entity or infrastructure service?
def get_password_hasher() -> DefaultPasswordHasher:
    return DefaultPasswordHasher()

# TODO: Entity or infrastructure service?
def get_token_service(request: Request) -> JwtTokenService:
    return JwtTokenService(request.app.state.config)
