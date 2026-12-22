from fastapi import HTTPException, status


class ApplicationError(Exception):
    """Base application-level exception, independent from transport layer."""

    def __init__(self, detail: str):
        super().__init__(detail)
        self.detail = detail


class NotFoundError(ApplicationError):
    pass


class ConflictError(ApplicationError):
    pass


class UnauthorizedError(ApplicationError):
    pass


class ForbiddenError(ApplicationError):
    pass


class ValidationError(ApplicationError):
    pass


class StorageUnavailableError(ApplicationError):
    pass


class ArgumentError(ApplicationError):
    pass


def to_http_exception(error: ApplicationError) -> HTTPException:
    if isinstance(error, NotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error.detail)
    if isinstance(error, ConflictError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=error.detail)
    if isinstance(error, UnauthorizedError):
        return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=error.detail)
    if isinstance(error, ForbiddenError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=error.detail)
    if isinstance(error, ValidationError):
        return HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=error.detail)
    if isinstance(error, StorageUnavailableError):
        return HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=error.detail)
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error.detail)