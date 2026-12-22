import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from jose import JWTError, jwt

from internal.app.config import Config
from internal.interfaces import ITokenService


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

        secret = self._config.JWT_SECRET
        algorithm = self._config.JWT_ALGORITHM
        access_expire_at = datetime.now(timezone.utc) + timedelta(minutes=self._config.JWT_ACCESS_TOKEN_EXPIRES_MIN)
        refresh_expire_at = datetime.now(timezone.utc) + timedelta(minutes=self._config.JWT_REFRESH_TOKEN_EXPIRES_MIN)
        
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

    def decode_token(self, token: str, options: dict = {}) -> dict:
        try:
            return jwt.decode(
                token,
                self._config.JWT_SECRET,
                algorithms=[self._config.JWT_ALGORITHM],
                options=options
            )
        except JWTError as e:
            raise ValueError("Invalid token") from e