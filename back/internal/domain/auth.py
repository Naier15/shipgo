from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from internal.core.config import Config
from internal.interfaces.auth import PasswordHasherInterface, SessionEntityInterface, TokenServiceInterface


crypto = CryptContext(schemes=["sha256_crypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return crypto.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return crypto.verify(password, password_hash)


def hash_refresh_token(token: str) -> str:
    # Refresh token hash must be deterministic for DB lookup.
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class DefaultPasswordHasher(PasswordHasherInterface):
    def hash_password(self, password: str) -> str:
        return hash_password(password)

    def verify_password(self, password: str, password_hash: str) -> bool:
        return verify_password(password, password_hash)

    def hash_refresh_token(self, token: str) -> str:
        return hash_refresh_token(token)


def get_token_expire_at_ts(expires_min: int) -> int:
    """Returns unix timestamp (seconds) when refresh token expires."""
    expire_at = datetime.now(timezone.utc) + timedelta(minutes=expires_min)
    return int(expire_at.replace(tzinfo=timezone.utc).timestamp())


def create_access_token(
    *,
    subject: str | int,
    secret: str,
    algorithm: str,
    expires_min: int,
    extra: dict[str, Any] | None = None,
) -> str:
    expire_at = datetime.now(timezone.utc) + timedelta(minutes=expires_min)
    payload: dict[str, Any] = {"sub": str(subject), "exp": expire_at, "type": "access"}
    if extra:
        payload.update(extra)

    return jwt.encode(payload, secret, algorithm=algorithm)


def create_refresh_token(
    *,
    subject: str | int,
    secret: str,
    algorithm: str,
    expires_min: int,
    extra: dict[str, Any] | None = None,
) -> str:
    expire_at = datetime.now(timezone.utc) + timedelta(minutes=expires_min)
    payload: dict[str, Any] = {
        "sub": str(subject),
        "exp": expire_at,
        "type": "refresh",
        "jti": secrets.token_urlsafe(16),
    }
    if extra:
        payload.update(extra)

    return jwt.encode(payload, secret, algorithm=algorithm)


def decode_token(
    token: str,
    secret: str,
    algorithm: str,
    *,
    options: dict[str, Any] | None = None,
) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            secret,
            algorithms=[algorithm],
            options=options,
        )
    except JWTError as e:
        raise ValueError("Invalid token") from e


class JwtTokenService(TokenServiceInterface):
    def __init__(self, config: Config):
        self._config = config

    def create_access_token(self, *, subject: int, email: str | None, admin: bool = False) -> str:
        extra: dict[str, Any] = {"admin": bool(admin)}
        if email:
            extra["email"] = email
        return create_access_token(
            subject=subject,
            secret=self._config.JWT_SECRET,
            algorithm=self._config.JWT_ALGORITHM,
            expires_min=self._config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
            extra=extra,
        )

    def create_refresh_token(self, *, subject: int) -> str:
        return create_refresh_token(
            subject=subject,
            secret=self._config.JWT_SECRET,
            algorithm=self._config.JWT_ALGORITHM,
            expires_min=self._config.JWT_REFRESH_TOKEN_EXPIRES_MIN,
        )

    def decode_token(self, token: str) -> dict:
        return decode_token(
            token=token,
            secret=self._config.JWT_SECRET,
            algorithm=self._config.JWT_ALGORITHM,
        )

    def get_refresh_expire_at_ts(self) -> int:
        return get_token_expire_at_ts(self._config.JWT_REFRESH_TOKEN_EXPIRES_MIN)

    def get_access_expire_at_ts(self) -> int:
        return get_token_expire_at_ts(self._config.JWT_ACCESS_TOKEN_EXPIRES_MIN)


def extract_refresh_subject(claims: dict) -> int:
    if claims.get("type") != "refresh":
        raise ValueError("Invalid token type")
    user_id = claims.get("sub")
    if user_id is None:
        raise ValueError("Invalid token payload")
    return int(user_id)


def has_active_session(session: SessionEntityInterface, now_ts: int) -> bool:
    return not session.revoked and session.expire_at >= now_ts
