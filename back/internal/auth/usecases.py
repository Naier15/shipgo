from datetime import datetime, timezone

from internal.adapters.session import Session
from internal.auth.dto import SessionU, SessionC, SessionR, UserC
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
from internal.core.context import Context
from internal.core.errors import ConflictError, ForbiddenError, NotFoundError, UnauthorizedError


async def signup(payload: UserC, context: Context) -> int:
    user_repository = User(context.session)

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

    await context.session.commit()
    return new_user.id


async def signin(payload: SessionC, context: Context) -> SessionR:
    user_repository = User(context.session)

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
        secret=context.config.JWT_SECRET,
        algorithm=context.config.JWT_ALGORITHM,
        expires_min=context.config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
        extra={"email": user.email} if user.email else None
    )
    refresh_token = create_refresh_token(
        subject=user.id,
        secret=context.config.JWT_SECRET,
        algorithm=context.config.JWT_ALGORITHM,
        expires_min=context.config.JWT_REFRESH_TOKEN_EXPIRES_MIN,
    )
    expires_at = get_token_expire_at_ts(
        context.config.JWT_REFRESH_TOKEN_EXPIRES_MIN
    )

    await Session(context.session).create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hash_refresh_token(refresh_token),
    )
    await context.session.commit()

    return SessionR(
        access_token=access_token,
        refresh_token=refresh_token,
        expired_at=expires_at,
    )


async def logout(
    user_id: int,
    refresh_token_plain: str | None,
    context: Context,
) -> None:
    """Помечает сессию(и) пользователя как revoked по refresh-токену из cookie или все активные сессии."""
    session_repo = Session(context.session)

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

    await context.session.commit()


async def refresh_tokens(payload: SessionU, context: Context) -> SessionR:
    try:
        data = decode_token(
            payload.refresh_token,
            context.config.JWT_SECRET,
            context.config.JWT_ALGORITHM
        )
    except ValueError:
        raise UnauthorizedError("Invalid refresh token")

    if data.get("type") != "refresh":
        raise UnauthorizedError("Invalid token type")

    user_id = data.get("sub")
    if user_id is None:
        raise UnauthorizedError("Invalid token payload")

    token_hash = hash_refresh_token(payload.refresh_token)
    session_repo = Session(context.session)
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

    user_repository = User(context.session)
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
        secret=context.config.JWT_SECRET,
        algorithm=context.config.JWT_ALGORITHM,
        expires_min=context.config.JWT_ACCESS_TOKEN_EXPIRES_MIN,
        extra={"email": user.email} if user.email else None,
    )
    new_refresh_token = create_refresh_token(
        subject=user.id,
        secret=context.config.JWT_SECRET,
        algorithm=context.config.JWT_ALGORITHM,
        expires_min=context.config.JWT_REFRESH_TOKEN_EXPIRES_MIN
    )
    expires_at = get_token_expire_at_ts(
        context.config.JWT_ACCESS_TOKEN_EXPIRES_MIN
    )

    await session_repo.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hash_refresh_token(new_refresh_token),
    )
    await context.session.commit()

    return SessionR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )