from datetime import datetime, timedelta, timezone
from typing import Any
import hashlib
from jose import JWTError, jwt
from passlib.context import CryptContext
from internal.core.config import the_config


crypto = CryptContext(schemes=["sha256_crypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return crypto.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return crypto.verify(password, password_hash)


def get_access_token_expires_in() -> int:
    """Returns access token lifetime in seconds."""
    return the_config.JWT_ACCESS_TOKEN_EXPIRES_MIN * 60


def get_refresh_token_expires_in() -> int:
    """Returns refresh token lifetime in seconds."""
    return the_config.JWT_REFRESH_TOKEN_EXPIRES_MIN * 60


def get_refresh_token_expire_at_ts() -> int:
    """Returns unix timestamp (seconds) when refresh token expires."""
    expire_at = datetime.now(timezone.utc) + timedelta(
        minutes=the_config.JWT_REFRESH_TOKEN_EXPIRES_MIN
    )
    return int(expire_at.replace(tzinfo=timezone.utc).timestamp())


def hash_refresh_token(token: str) -> str:
    # Refresh token hash must be deterministic for DB lookup.
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_access_token(*, subject: str | int, extra: dict[str, Any] | None = None) -> str:
    expire_at = datetime.now(timezone.utc) + timedelta(
        minutes=the_config.JWT_ACCESS_TOKEN_EXPIRES_MIN
    )

    payload: dict[str, Any] = {"sub": str(subject), "exp": expire_at, "type": "access"}
    if extra:
        payload.update(extra)

    return jwt.encode(payload, the_config.JWT_SECRET, algorithm=the_config.JWT_ALGORITHM)


def create_refresh_token(*, subject: str | int, extra: dict[str, Any] | None = None) -> str:
    expire_at = datetime.now(timezone.utc) + timedelta(
        minutes=the_config.JWT_REFRESH_TOKEN_EXPIRES_MIN
    )

    payload: dict[str, Any] = {"sub": str(subject), "exp": expire_at, "type": "refresh"}
    if extra:
        payload.update(extra)

    return jwt.encode(payload, the_config.JWT_SECRET, algorithm=the_config.JWT_ALGORITHM)


def decode_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            the_config.JWT_SECRET,
            algorithms=[the_config.JWT_ALGORITHM],
        )
    except JWTError as e:
        raise ValueError("Invalid token") from e

