from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
import logging

from internal.adapters.database import get_session
from internal.auth.dto import SigninInput, SigninOutput, SignupInput, SignupOutput
from internal.auth.usecases import signin, signup


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix='/v1/auth',
    tags=['Auth']
)

@router_v1.post("/signup", response_model = SignupOutput, status_code = status.HTTP_201_CREATED)
async def signup_(payload: SignupInput, session: AsyncSession = Depends(get_session)) -> SignupOutput:
    if not payload.email and not payload.phone:
        raise HTTPException(
            status_code = status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail = "Either 'email' or 'phone' must be provided",
        )

    return await signup(payload, session)


@router_v1.post("/signin", response_model = SigninOutput)
async def signin_(payload: SigninInput, session: AsyncSession = Depends(get_session)) -> SigninOutput:
    if not payload.email and not payload.phone:
        raise HTTPException(
            status_code = status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail = "Either 'email' or 'phone' must be provided",
        )

    return await signin(payload, session)