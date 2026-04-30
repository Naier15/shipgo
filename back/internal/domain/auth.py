from internal.interfaces.auth import SessionEntityInterface


def extract_refresh_subject(claims: dict) -> int:
    if claims.get("type") != "refresh":
        raise ValueError("Invalid token type")
    user_id = claims.get("sub")
    if user_id is None:
        raise ValueError("Invalid token payload")
    return int(user_id)


def has_active_session(session: SessionEntityInterface, now_ts: int) -> bool:
    return not session.revoked and session.expire_at >= now_ts
