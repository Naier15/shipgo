from datetime import datetime, timedelta, timezone
from typing import Any
from jose import JWTError, jwt
from passlib.context import CryptContext
from internal.core.config import the_config


crypto = CryptContext(schemes=["sha256_crypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return crypto.hash(password)

def verify_password(password: str, password_hash: str) -> bool:
    return crypto.verify(password, password_hash)

def create_access_token(*, subject: str | int, extra: dict[str, Any] | None = None) -> str:
    expires = timedelta(minutes=the_config.JWT_ACCESS_TOKEN_EXPIRES_MIN)
    expire_at = datetime.now(timezone.utc) + expires

    payload: dict[str, Any] = {"sub": str(subject), "exp": expire_at}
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

