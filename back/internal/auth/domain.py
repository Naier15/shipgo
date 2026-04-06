from datetime import datetime, timedelta, timezone
from typing import Any
import hashlib
from jose import JWTError, jwt
from passlib.context import CryptContext


crypto = CryptContext(schemes=["sha256_crypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return crypto.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return crypto.verify(password, password_hash)


def hash_refresh_token(token: str) -> str:
    # Refresh token hash must be deterministic for DB lookup.
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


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
    extra: dict[str, Any] | None = None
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
    extra: dict[str, Any] | None = None
) -> str:
    expire_at = datetime.now(timezone.utc) + timedelta(minutes=expires_min)
    payload: dict[str, Any] = {"sub": str(subject), "exp": expire_at, "type": "refresh"}
    if extra:
        payload.update(extra)

    return jwt.encode(payload, secret, algorithm=algorithm)


def decode_token(
    token: str,
    secret: str,
    algorithm: str
) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            secret,
            algorithms=[algorithm],
        )
    except JWTError as e:
        raise ValueError("Invalid token")

