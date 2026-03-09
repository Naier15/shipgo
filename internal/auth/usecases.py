from internal.adapters.session import Session
from internal.auth.dto import RefreshInput, SigninInput, SigninOutput, SignupInput, SignupOutput
from internal.adapters.user import User
from internal.auth.domain import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_access_token_expires_in,
    hash_password,
    verify_password,
)
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status


async def signup(payload: SignupInput, session: AsyncSession) -> SignupOutput:
    user_repository = User(session)

    if payload.email and await user_repository.get_by_email(payload.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )
    if payload.phone and await user_repository.get_by_phone(payload.phone):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Phone already registered",
        )

    new_user = await user_repository.create(
        surname=payload.surname,
        name=payload.name,
        middle_name=payload.middle_name,
        phone=payload.phone,
        email=payload.email,
        password=hash_password(payload.password),
    )

    await session.commit()

    return SignupOutput(id=new_user.id)


async def signin(payload: SigninInput, session: AsyncSession) -> SigninOutput:
    user_repository = User(session)

    if payload.phone:
        user = await user_repository.get_by_phone(payload.phone)
    elif payload.email:
        user = await user_repository.get_by_email(payload.email)
    else:
        user = None

    if user is None or not user.password or not verify_password(payload.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        subject=user.id, 
        extra={"email": user.email} if user.email else None
    )
    refresh_token = create_refresh_token(subject=user.id)
    expires_in = get_access_token_expires_in()

    await Session(session).create(user_id=user.id)
    await session.commit()

    return SigninOutput(
        access_token=access_token,
        refresh_token=refresh_token,
        expired_in=expires_in
    )


async def refresh_tokens(payload: RefreshInput, session: AsyncSession) -> SigninOutput:
    try:
        data = decode_token(payload.refresh_token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if data.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = data.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_repository = User(session)
    user = await user_repository.get(int(user_id))
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        subject=user.id, 
        extra={"email": user.email} if user.email else None
    )
    refresh_token = create_refresh_token(
        subject=user.id, 
        extra={'exp': data.get("exp")}
    )
    expires_in = get_access_token_expires_in()

    return SigninOutput(
        access_token=access_token,
        refresh_token=refresh_token,
        expired_in=expires_in
    )