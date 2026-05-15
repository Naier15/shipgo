from __future__ import annotations

import errno
from typing import TypeAlias

from botocore.exceptions import (
    BotoCoreError,
    ClientError,
    ConnectionClosedError,
    EndpointConnectionError,
)

try:
    from aiohttp import ClientConnectorError, ClientOSError, ServerDisconnectedError
except ImportError:  # pragma: no cover
    ClientConnectorError = ()  # type: ignore[misc, assignment]
    ClientOSError = ()  # type: ignore[misc, assignment]
    ServerDisconnectedError = ()  # type: ignore[misc, assignment]

_StorageUnavailableTypes: TypeAlias = tuple[type[BaseException], ...]

_STORAGE_UNAVAILABLE_TYPES: _StorageUnavailableTypes = (
    EndpointConnectionError,
    ConnectionClosedError,
    ConnectionError,
    TimeoutError,
    *(
        (ClientConnectorError, ClientOSError, ServerDisconnectedError)
        if isinstance(ClientConnectorError, type)
        else ()
    ),
)

_OS_ERRNOS = frozenset({
    errno.ECONNREFUSED,
    errno.ECONNRESET,
    errno.ECONNABORTED,
    errno.ENETUNREACH,
    errno.EHOSTUNREACH,
    errno.ENOTCONN,
})


def is_storage_unavailable(exc: BaseException) -> bool:
    if isinstance(exc, _STORAGE_UNAVAILABLE_TYPES):
        return True
    if isinstance(exc, OSError):
        if getattr(exc, "errno", None) in _OS_ERRNOS:
            return True
        message = str(exc).lower()
        if "name or service not known" in message or "nodename nor servname" in message:
            return True
    if isinstance(exc, BotoCoreError) and not isinstance(exc, ClientError):
        return True
    if isinstance(exc, ClientError):
        code = exc.response.get("Error", {}).get("Code", "")
        if code in {"RequestTimeout", "RequestTimeoutException", "InternalError", "ServiceUnavailable"}:
            return True
    cause = exc.__cause__
    if cause is not None and cause is not exc:
        return is_storage_unavailable(cause)
    context = exc.__context__
    if context is not None and context is not exc and context is not cause:
        return is_storage_unavailable(context)
    return False
