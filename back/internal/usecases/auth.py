from internal.core.errors import ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError
from internal.domain.auth import extract_refresh_subject, has_active_session
from internal.dto.auth import SessionC, SessionInternalR, SessionU, UserC
from internal.interfaces.auth import (
    ClockInterface,
    PasswordHasherInterface,
    SessionRepoInterface,
    TokenServiceInterface,
    UserRepoInterface,
)
from internal.interfaces.common import UnitOfWorkInterface
from internal.interfaces.suppliers import SupplierRepoInterface
from internal.usecases.suppliers import create_stub_supplier_for_user
from internal.utils import format_phone


def _normalize_phone(phone: str | None) -> str | None:
    if phone is None:
        return None
    try:
        return format_phone(phone)
    except ValueError as exc:
        raise ValidationError("Invalid phone number") from exc


async def signup(
    payload: UserC,
    users: UserRepoInterface,
    suppliers: SupplierRepoInterface,
    hasher: PasswordHasherInterface,
    uow: UnitOfWorkInterface,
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
        password=hasher.hash_password(payload.password),
    )

    await create_stub_supplier_for_user(repo=suppliers, user_id=new_user.id)

    await uow.commit()
    return new_user.id


async def signin(
    payload: SessionC,
    users: UserRepoInterface,
    sessions: SessionRepoInterface,
    tokens: TokenServiceInterface,
    hasher: PasswordHasherInterface,
    uow: UnitOfWorkInterface,
) -> SessionInternalR:
    normalized_phone = _normalize_phone(payload.phone)

    if normalized_phone:
        user = await users.get_by_phone(normalized_phone)
    elif payload.email:
        user = await users.get_by_email(payload.email)
    else:
        user = None

    if user is None or not user.password or not hasher.verify_password(payload.password, user.password):
        raise UnauthorizedError("Incorrect credentials")

    for s in await sessions.get_active_by_user_id_for_update(user.id):
        if not s.revoked:
            await sessions.update(s.id, revoked=True)

    access_token = tokens.create_access_token(
        subject=user.id,
        email=user.email,
        admin=bool(getattr(user, "admin", False)),
    )
    refresh_token = tokens.create_refresh_token(
        subject=user.id,
    )
    expires_at = tokens.get_refresh_expire_at_ts()

    await sessions.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hasher.hash_refresh_token(refresh_token),
    )
    await uow.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=refresh_token,
        expired_at=expires_at,
    )


async def logout(
    user_id: int,
    refresh_token_plain: str | None,
    sessions: SessionRepoInterface,
    hasher: PasswordHasherInterface,
    uow: UnitOfWorkInterface,
) -> None:
    """Помечает сессию(и) пользователя как revoked по refresh-токену из cookie или все активные сессии."""
    if refresh_token_plain:
        token_hash = hasher.hash_refresh_token(refresh_token_plain)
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

    await uow.commit()


async def refresh_tokens(
    payload: SessionU,
    users: UserRepoInterface,
    sessions: SessionRepoInterface,
    tokens: TokenServiceInterface,
    hasher: PasswordHasherInterface,
    clock: ClockInterface,
    uow: UnitOfWorkInterface,
) -> SessionInternalR:
    try:
        data = tokens.decode_token(payload.refresh_token)
    except ValueError:
        raise UnauthorizedError("Invalid refresh token")

    try:
        user_id = extract_refresh_subject(data)
    except ValueError as e:
        raise UnauthorizedError(str(e)) from e

    token_hash = hasher.hash_refresh_token(payload.refresh_token)
    session_model = await sessions.get_by_refresh_token_hash_for_update(token_hash)

    if session_model is None:
        raise UnauthorizedError("Session not found")

    if session_model.user_id != user_id:
        raise UnauthorizedError("Token/user mismatch")

    if session_model.revoked:
        raise UnauthorizedError("Refresh token revoked")

    now_ts = clock.now_ts()
    if session_model.expire_at < now_ts:
        raise UnauthorizedError("Refresh token expired")

    user = await users.get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    access_token = tokens.create_access_token(
        subject=user.id,
        email=user.email,
        admin=bool(getattr(user, "admin", False)),
    )
    new_refresh_token = tokens.create_refresh_token(
        subject=user.id,
    )
    expires_at = tokens.get_refresh_expire_at_ts()

    await sessions.update(
        session_model.id,
        refresh_token=hasher.hash_refresh_token(new_refresh_token),
        expire_at=expires_at,
        revoked=False,
    )
    await uow.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )


async def refresh_tokens_by_user_id(
    user_id: int,
    users: UserRepoInterface,
    sessions: SessionRepoInterface,
    tokens: TokenServiceInterface,
    hasher: PasswordHasherInterface,
    clock: ClockInterface,
    uow: UnitOfWorkInterface,
) -> SessionInternalR:
    now_ts = clock.now_ts()

    user = await users.get(user_id)
    if user is None:
        raise NotFoundError("User not found")

    user_sessions = await sessions.get_active_by_user_id_for_update(user_id)
    active_sessions = [s for s in user_sessions if has_active_session(s, now_ts)]
    if not active_sessions:
        raise UnauthorizedError("No active session to refresh")

    for s in active_sessions:
        await sessions.update(s.id, revoked=True)

    access_token = tokens.create_access_token(
        subject=user.id,
        email=user.email,
        admin=bool(getattr(user, "admin", False)),
    )
    new_refresh_token = tokens.create_refresh_token(
        subject=user.id,
    )
    expires_at = tokens.get_refresh_expire_at_ts()
    await sessions.create(
        user_id=user.id,
        expire_at=expires_at,
        refresh_token=hasher.hash_refresh_token(new_refresh_token),
    )
    await uow.commit()

    return SessionInternalR(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expired_at=expires_at,
    )
