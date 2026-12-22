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