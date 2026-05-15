from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from internal.domain.auth import decode_token
from internal.core.config import Config

bearer_scheme = HTTPBearer()
optional_bearer_scheme = HTTPBearer(auto_error=False)


def require_access_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Security(bearer_scheme)
) -> dict:
    config: Config = request.app.state.config
    token = credentials.credentials
    try:
        payload = decode_token(
            token,
            config.JWT_SECRET,
            config.JWT_ALGORITHM
        )
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return payload


def require_access_token_optional(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Security(optional_bearer_scheme),
) -> dict | None:
    if credentials is None:
        return None
    return require_access_token(request=request, credentials=credentials)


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