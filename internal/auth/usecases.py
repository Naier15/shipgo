from internal.adapters.session import Session
from internal.auth.dto import SigninInput, SigninOutput, SignupInput, SignupOutput
from internal.adapters.user import User
from internal.auth.domain import create_access_token, hash_password, verify_password
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status


async def signup(payload: SignupInput, session: AsyncSession) -> SignupOutput:
    user_repository = User(session)

    if payload.email and await user_repository.get_by_email(payload.email):
        raise HTTPException(
            status_code = status.HTTP_409_CONFLICT, 
            detail = "Email already registered"
        )
    if payload.phone and await user_repository.get_by_phone(payload.phone):
        raise HTTPException(
            status_code = status.HTTP_409_CONFLICT, 
            detail = "Phone already registered"
        )

    new_user = await user_repository.create(
        surname = payload.surname,
        name = payload.name,
        middle_name = payload.middle_name,
        phone = payload.phone,
        email = payload.email,
        password = hash_password(payload.password),
    )

    await session.commit()

    return SignupOutput(
        id = new_user.id
    )


async def signin(payload: SigninInput, session: AsyncSession) -> SigninOutput:
    user_repository = User(session)

    if payload.phone:
        user = await user_repository.get_by_phone(payload.phone)
    elif payload.email:
        user = await user_repository.get_by_email(payload.email)

    if user is None or not user.password or not verify_password(payload.password, user.password):
        raise HTTPException(
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail = "Incorrect credentials",
            headers = {"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(subject=user.id, extra={"email": user.email} if user.email else None)

    await Session(session).create(
        user_id = user.id
    )
    await session.commit()

    return SigninOutput(
        access_token = access_token
    )