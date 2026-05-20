from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from internal.domain.auth import decode_token
from internal.core.config import Config

bearer_scheme = HTTPBearer()
optional_bearer_scheme = HTTPBearer(auto_error=False)


def _parse_access_payload(token: str, config: Config) -> dict | None:
    try:
        payload = decode_token(
            token,
            config.JWT_SECRET,
            config.JWT_ALGORITHM,
        )
    except ValueError:
        return None

    if payload.get("type") != "access":
        return None

    if payload.get("sub") is None:
        return None

    return payload


def require_access_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Security(bearer_scheme)
) -> dict:
    config: Config = request.app.state.config
    payload = _parse_access_payload(credentials.credentials, config)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return payload


def require_access_token_optional(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Security(optional_bearer_scheme),
) -> dict | None:
    """Валидный access-токен или None (просроченный Bearer не блокирует refresh по cookie)."""
    if credentials is None:
        return None

    config: Config = request.app.state.config
    return _parse_access_payload(credentials.credentials, config)


def require_current_user_id(
    payload: dict = Depends(require_access_token),
) -> int:
    """Идентификатор пользователя из access-токена (sub)."""
    sub = payload.get("sub")
    if sub is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        return int(sub)
    except (TypeError, ValueError) as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user id in token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from e
