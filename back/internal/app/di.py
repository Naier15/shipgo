from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from internal.repositories import (
    CategoryRepository,
    DocumentRepository,
    SessionRepository,
    ServiceRepository,
    FeedbackRepository,
    SupplierRepository,
    UserRepository,
)
from .search import SearchService
from .hasher import Hasher
from .file import FileService
from .jwt import JwtTokenService
from pkg.elasticsearch import Elastic, get_elastic
from pkg.minio import Minio, get_minio
from pkg.postgres import get_session


class DIContainer:

    # Repositories
    @staticmethod
    def get_service_repo(session: AsyncSession = Depends(get_session)) -> ServiceRepository:
        return ServiceRepository(session)

    @staticmethod
    def get_document_repo(session: AsyncSession = Depends(get_session)) -> DocumentRepository:
        return DocumentRepository(session)

    @staticmethod
    def get_feedback_repo(session: AsyncSession = Depends(get_session)) -> FeedbackRepository:
        return FeedbackRepository(session)

    @staticmethod
    def get_supplier_repo(session: AsyncSession = Depends(get_session)) -> SupplierRepository:
        return SupplierRepository(session)

    @staticmethod
    def get_user_repo(session: AsyncSession = Depends(get_session)) -> UserRepository:
        return UserRepository(session)

    @staticmethod
    def get_session_repo(session: AsyncSession = Depends(get_session)) -> SessionRepository:
        return SessionRepository(session)

    @staticmethod
    def get_category_repo(session: AsyncSession = Depends(get_session)) -> CategoryRepository:
        return CategoryRepository(session)


    # Services
    @staticmethod
    def get_search(elastic: Elastic = Depends(get_elastic)) -> SearchService:
        return SearchService(elastic)

    @staticmethod
    def get_file_storage(minio: Minio = Depends(get_minio)) -> FileService:
        return FileService(minio)

    @staticmethod
    def get_hasher() -> Hasher:
        return Hasher()

    @staticmethod
    def get_token_service(request: Request) -> JwtTokenService:
        return JwtTokenService(request.app.state.config)
