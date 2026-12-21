from internal.domain import User
from internal.core.errors import ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError
from internal.domain.auth import extract_refresh_subject, has_active_session
from internal.dto.auth import SessionC, SessionInternalR, SessionU, UserC
from internal.interfaces.auth import (
    PasswordHasherInterface,
)
from internal.interfaces import (
    ITransactional, 
    ISupplierRepository,
    IUserRepository,
    ISessionRepository,
    ITokenService,
)
from internal.usecases.suppliers import create_stub_supplier_for_user
from pkg.clock import Clock


def _normalize_phone(phone: str | None) -> str | None:
    if phone is None:
        return None
    try:
        return User.normalize_phone(phone)
    except ValueError as exc:
        raise ValidationError("Invalid phone number") from exc


async def signup(
    payload: UserC,
    users: IUserRepository,
    suppliers: ISupplierRepository,
    hasher: PasswordHasherInterface,
    transaction: ITransactional,
) -> int:
    normalized_phone = _normalize_phone(payload.phone)

    if payload.email and await users.get_by_email(payload.email):
        raise ConflictError("Email already registered")
    if normalized_phone and await users.get_by_phone(normalized_phone):
        raise ConflictError("Phone already registered")

    new_user = await users.create(
        surname=payload.surname,
        name=payload.name,
        middle_name=payload.middle_name,
        phone=normalized_phone,
        email=payload.email,
        password=hasher.hash(payload.password),
    )

    await create_stub_supplier_for_user(repo=suppliers, user_id=new_user.id)

    await transaction.commit()
    return new_user.id


async def signin(
    payload: SessionC,
    users: IUserRepository,
    sessions: ISessionRepository,
    tokens: ITokenService,
    hasher: PasswordHasherInterface,
    transaction: ITransactional,
) -> SessionInternalR:
    normalized_phone = _normalize_phone(payload.phone)

    if normalized_phone:
        user = await users.get_by_phone(normalized_phone)
    elif payload.email:
        user = await users.get_by_email(payload.email)
    else:
        user = None

    if user is None or not user.password or not hasher.verify(payload.password, user.password):
        raise UnauthorizedError("Incorrect credentials")

    for s in await sessions.get_active_by_user_id_for_update(user.id):
        if not s.revoked:
            await sessions.update(s.id, revoked=True)

    access_token, refresh_token = tokens.create_tokens(
        subject=user.id,
        email=user.email,
        admin=bool(getattr(user, "admin", False)),
    )
    expires_at = tokens.decode_token(refresh_token).get("exp")
    if not expires_at or not isinstance(expires_at, int):
        raise UnauthorizedError("Invalid refresh token")

    await sessions.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hasher.encode(refresh_token),
    )
    await transaction.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=refresh_token,
        expired_at=expires_at,
    )


async def logout(
    user_id: int,
    refresh_token_plain: str | None,
    sessions: ISessionRepository,
    hasher: PasswordHasherInterface,
    transaction: ITransactional,
) -> None:
    """Помечает сессию(и) пользователя как revoked по refresh-токену из cookie или все активные сессии."""
    if refresh_token_plain:
        token_hash = hasher.encode(refresh_token_plain)
        row = await sessions.get_by_refresh_token_hash(token_hash)
        if row is not None:
            if row.user_id != user_id:
                raise ForbiddenError("Refresh session does not belong to this user")
            await sessions.update(row.id, revoked=True)
        else:
            for s in await sessions.get_by_user_id(user_id):
                if not s.revoked:
                    await sessions.update(s.id, revoked=True)
    else:
        for s in await sessions.get_by_user_id(user_id):
            if not s.revoked:
                await sessions.update(s.id, revoked=True)

    await transaction.commit()


async def refresh_tokens(
    payload: SessionU,
    users: IUserRepository,
    sessions: ISessionRepository,
    tokens: ITokenService,
    hasher: PasswordHasherInterface,
    transaction: ITransactional,
) -> SessionInternalR:
    try:
        data = tokens.decode_token(payload.refresh_token)
    except ValueError:
        raise UnauthorizedError("Invalid refresh token")

    try:
        user_id = extract_refresh_subject(data)
    except ValueError as e:
        raise UnauthorizedError(str(e)) from e

    token_hash = hasher.encode(payload.refresh_token)
    session_model = await sessions.get_by_refresh_token_hash_for_update(token_hash)

    if session_model is None:
        raise UnauthorizedError("Session not found")

    if session_model.user_id != user_id:
        raise UnauthorizedError("Token/user mismatch")

    if session_model.revoked:
        raise UnauthorizedError("Refresh token revoked")

    now = Clock.now()
    if session_model.expire_at < now:
        raise UnauthorizedError("Refresh token expired")

    user = await users.get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    access_token, new_refresh_token = tokens.create_tokens(
        subject=user.id,
        email=user.email,
        admin=bool(getattr(user, "admin", False)),
    )
    expires_at = tokens.decode_token(new_refresh_token).get("exp")
    if not expires_at or not isinstance(expires_at, int):
        raise UnauthorizedError("Invalid refresh token")

    await sessions.update(
        session_model.id,
        refresh_token=hasher.encode(new_refresh_token),
        expire_at=expires_at,
        revoked=False,
    )
    await transaction.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )


async def refresh_tokens_by_user_id(
    user_id: int,
    users: IUserRepository,
    sessions: ISessionRepository,
    tokens: ITokenService,
    hasher: PasswordHasherInterface,
    transaction: ITransactional,
) -> SessionInternalR:
    now = Clock.now()

    user = await users.get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    user_sessions = await sessions.get_active_by_user_id_for_update(user_id)
    active_sessions = [s for s in user_sessions if has_active_session(s, now)]
    if not active_sessions:
        raise UnauthorizedError("No active session to refresh")

    for s in active_sessions:
        await sessions.update(s.id, revoked=True)

    access_token, new_refresh_token = tokens.create_tokens(
        subject=user.id,
        email=user.email,
        admin=bool(getattr(user, "admin", False)),
    )
    expires_at = tokens.decode_token(new_refresh_token).get("exp")
    if not expires_at or not isinstance(expires_at, int):
        raise UnauthorizedError("Invalid refresh token")

    await sessions.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hasher.encode(new_refresh_token),
    )
    await transaction.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )
