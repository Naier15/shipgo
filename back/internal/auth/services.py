from datetime import datetime, timezone

from internal.auth.domain import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_token_expire_at_ts,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from internal.core.config import Config
from internal.interfaces.auth import ClockInterface, PasswordHasherInterface, TokenServiceInterface


class JwtTokenService(TokenServiceInterface):
    def __init__(self, config: Config):
        self._config = config

    def create_access_token(self, *, subject: int, email: str | None) -> str:
        return create_access_token(
            subject=subject,
            secret=self._config.JWT_SECRET,
            algorithm=self._config.JWT_ALGORITHM,
            expires_min=self._config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
            extra={"email": email} if email else None,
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


class DefaultPasswordHasher(PasswordHasherInterface):
    def hash_password(self, password: str) -> str:
        return hash_password(password)

    def verify_password(self, password: str, password_hash: str) -> bool:
        return verify_password(password, password_hash)

    def hash_refresh_token(self, token: str) -> str:
        return hash_refresh_token(token)


class UtcClock(ClockInterface):
    def now_ts(self) -> int:
        return int(datetime.now(timezone.utc).timestamp())
