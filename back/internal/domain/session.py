class Session:
    def __init__(self, *, user_id: int, expire_at: int, revoked: bool = False) -> None:
        self.user_id = user_id
        self.expire_at = expire_at
        self.revoked = revoked

    def is_active(self, now_ts: int) -> bool:
        """Источник: internal/domain/auth.py, has_active_session."""
        return not self.revoked and self.expire_at >= now_ts

    def belongs_to(self, user_id: int) -> bool:
        """Источник: internal/usecases/auth.py, logout (чужой refresh запрещён)
        и refresh_tokens (token/user mismatch).
        """
        return self.user_id == user_id

    def can_refresh(self, *, token_user_id: int, now_ts: int) -> bool:
        """Источник: internal/usecases/auth.py, refresh_tokens.
        Сессия обновляется, если она принадлежит пользователю из токена и ещё активна.
        """
        return self.belongs_to(token_user_id) and self.is_active(now_ts)

    def should_revoke_on_sign_in(self) -> bool:
        """Источник: internal/usecases/auth.py, signin.
        Новый вход отзывает каждую не отозванную сессию пользователя.
        """
        return not self.revoked

    @staticmethod
    def refresh_subject(claims: dict) -> int:
        """Источник: internal/domain/auth.py, extract_refresh_subject."""
        if claims.get("type") != "refresh":
            raise ValueError("Invalid token type")
        user_id = claims.get("sub")
        if user_id is None:
            raise ValueError("Invalid token payload")
        return int(user_id)
