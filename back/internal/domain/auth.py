from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from internal.core.config import Config
from internal.interfaces.auth import PasswordHasherInterface, ISession
from internal.interfaces import ITokenService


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


def create_tokens(
    *,
    subject: str | int,
    secret: str,
    algorithm: str,
    access_expires_min: int,
    refresh_expires_min: int,
    extra: dict[str, Any] | None = None,
) -> tuple[str, str]:
    access_expire_at = datetime.now(timezone.utc) + timedelta(minutes=access_expires_min)
    refresh_expire_at = datetime.now(timezone.utc) + timedelta(minutes=refresh_expires_min)
    
    access_payload = {
        "sub": str(subject), 
        "exp": access_expire_at, 
        "type": "access"
    }
    if extra:
        access_payload.update(extra)

    access_token = jwt.encode(access_payload, secret, algorithm=algorithm)

    refresh_payload = {
        "sub": str(subject), 
        "exp": refresh_expire_at, 
        "type": "refresh",
        "jti": secrets.token_urlsafe(16)
    }

    refresh_token = jwt.encode(refresh_payload, secret, algorithm=algorithm)
    return access_token, refresh_token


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


class JwtTokenService(ITokenService):
    def __init__(self, config: Config):
        self._config = config

    def create_tokens(self, 
        *, 
        subject: int, 
        email: str | None, 
        admin: bool = False
    ) -> tuple[str, str]:
        extra: dict[str, Any] = {"admin": bool(admin)}
        if email:
            extra["email"] = email
        return create_tokens(
            subject=subject,
            secret=self._config.JWT_SECRET,
            algorithm=self._config.JWT_ALGORITHM,
            access_expires_min=self._config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
            refresh_expires_min=self._config.JWT_REFRESH_TOKEN_EXPIRES_MIN,
            extra=extra,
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


def has_active_session(session: ISession, now_ts: int) -> bool:
    return not session.revoked and session.expire_at >= now_ts
