from datetime import datetime, timezone

from internal.adapters.session import Session
from internal.auth.dto import SessionU, SessionC, SessionInternalR, UserC
from internal.adapters.user import User
from internal.auth.domain import (
    create_access_token,
    create_refresh_token,
    get_token_expire_at_ts,
    decode_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from internal.core.config import Config
from internal.core.errors import ConflictError, ForbiddenError, NotFoundError, UnauthorizedError
from sqlalchemy.ext.asyncio import AsyncSession


async def signup(payload: UserC, session: AsyncSession) -> int:
    user_repository = User(session)

    if payload.email and await user_repository.get_by_email(payload.email):
        raise ConflictError("Email already registered")
    if payload.phone and await user_repository.get_by_phone(payload.phone):
        raise ConflictError("Phone already registered")

    new_user = await user_repository.create(
        surname=payload.surname,
        name=payload.name,
        middle_name=payload.middle_name,
        phone=payload.phone,
        email=payload.email,
        password=hash_password(payload.password),
    )

    await session.commit()
    return new_user.id


async def signin(payload: SessionC, session: AsyncSession, config: Config) -> SessionInternalR:
    user_repository = User(session)

    if payload.phone:
        user = await user_repository.get_by_phone(payload.phone)
    elif payload.email:
        user = await user_repository.get_by_email(payload.email)
    else:
        user = None

    if user is None or not user.password or not verify_password(payload.password, user.password):
        raise UnauthorizedError("Incorrect credentials")

    access_token = create_access_token(
        subject=user.id,
        secret=config.JWT_SECRET,
        algorithm=config.JWT_ALGORITHM,
        expires_min=config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
        extra={"email": user.email} if user.email else None
    )
    refresh_token = create_refresh_token(
        subject=user.id,
        secret=config.JWT_SECRET,
        algorithm=config.JWT_ALGORITHM,
        expires_min=config.JWT_REFRESH_TOKEN_EXPIRES_MIN,
    )
    expires_at = get_token_expire_at_ts(
        config.JWT_REFRESH_TOKEN_EXPIRES_MIN
    )

    await Session(session).create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hash_refresh_token(refresh_token),
    )
    await session.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=refresh_token,
        expired_at=expires_at,
    )


async def logout(
    user_id: int,
    refresh_token_plain: str | None,
    session: AsyncSession,
) -> None:
    """Помечает сессию(и) пользователя как revoked по refresh-токену из cookie или все активные сессии."""
    session_repo = Session(session)

    if refresh_token_plain:
        token_hash = hash_refresh_token(refresh_token_plain)
        row = await session_repo.get_by_refresh_token_hash(token_hash)
        if row is not None:
            if row.user_id != user_id:
                raise ForbiddenError("Refresh session does not belong to this user")
            await session_repo.update(row.id, revoked=True)
        else:
            for s in await session_repo.get_by_user_id(user_id):
                if not s.revoked:
                    await session_repo.update(s.id, revoked=True)
    else:
        for s in await session_repo.get_by_user_id(user_id):
            if not s.revoked:
                await session_repo.update(s.id, revoked=True)

    await session.commit()


async def refresh_tokens(payload: SessionU, session: AsyncSession, config: Config) -> SessionInternalR:
    try:
        data = decode_token(
            payload.refresh_token,
            config.JWT_SECRET,
            config.JWT_ALGORITHM
        )
    except ValueError:
        raise UnauthorizedError("Invalid refresh token")

    if data.get("type") != "refresh":
        raise UnauthorizedError("Invalid token type")

    user_id = data.get("sub")
    if user_id is None:
        raise UnauthorizedError("Invalid token payload")

    token_hash = hash_refresh_token(payload.refresh_token)
    session_repo = Session(session)
    session_model = await session_repo.get_by_refresh_token_hash(token_hash)

    if session_model is None:
        raise UnauthorizedError("Session not found")

    if session_model.user_id != int(user_id):
        raise UnauthorizedError("Token/user mismatch")

    if session_model.revoked:
        raise UnauthorizedError("Refresh token revoked")

    now_ts = int(datetime.now(timezone.utc).timestamp())
    if session_model.expire_at < now_ts:
        raise UnauthorizedError("Refresh token expired")

    user_repository = User(session)
    user = await user_repository.get(int(user_id))
    if user is None:
        raise NotFoundError("User not found")

    # Rotate refresh token: revoke old and issue new
    await session_repo.update(
        session_model.id,
        revoked=True,
    )

    access_token = create_access_token(
        subject=user.id,
        secret=config.JWT_SECRET,
        algorithm=config.JWT_ALGORITHM,
        expires_min=config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
        extra={"email": user.email} if user.email else None,
    )
    new_refresh_token = create_refresh_token(
        subject=user.id,
        secret=config.JWT_SECRET,
        algorithm=config.JWT_ALGORITHM,
        expires_min=config.JWT_REFRESH_TOKEN_EXPIRES_MIN
    )
    expires_at = get_token_expire_at_ts(
        config.JWT_ACCESS_TOKEN_EXPIRES_MIN
    )

    await session_repo.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hash_refresh_token(new_refresh_token),
    )
    await session.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )


async def refresh_tokens_by_user_id(
    user_id: int,
    session: AsyncSession,
    config: Config,
) -> SessionInternalR:
    now_ts = int(datetime.now(timezone.utc).timestamp())
    session_repo = Session(session)
    user_repository = User(session)

    user = await user_repository.get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    user_sessions = await session_repo.get_by_user_id(user_id)
    active_sessions = [
        s for s in user_sessions if not s.revoked and s.expire_at >= now_ts
    ]
    if not active_sessions:
        raise UnauthorizedError("No active session to refresh")

    # Rotate all active sessions created before this refresh.
    for s in active_sessions:
        await session_repo.update(s.id, revoked=True)

    access_token = create_access_token(
        subject=user.id,
        secret=config.JWT_SECRET,
        algorithm=config.JWT_ALGORITHM,
        expires_min=config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
        extra={"email": user.email} if user.email else None,
    )
    new_refresh_token = create_refresh_token(
        subject=user.id,
        secret=config.JWT_SECRET,
        algorithm=config.JWT_ALGORITHM,
        expires_min=config.JWT_REFRESH_TOKEN_EXPIRES_MIN,
    )
    expires_at = get_token_expire_at_ts(
        config.JWT_ACCESS_TOKEN_EXPIRES_MIN
    )
    await session_repo.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hash_refresh_token(new_refresh_token),
    )
    await session.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )