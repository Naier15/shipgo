from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
import logging

from internal.core.context import Context
from pkg.postgres import get_session
from internal.auth.dto import RefreshInput, SigninInput, SigninOutput, SignupInput, SignupOutput
from internal.auth.usecases import refresh_tokens, signin, signup
from internal.middleware.auth import require_access_token

logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/auth",
    tags=["Auth"],
)

@router_v1.get("/")
async def welcome(payload: dict = Depends(require_access_token)): 
    return {
        "message": "Welcome to Shipgo", 
        "token_data": payload
    }

@router_v1.post("/signup", response_model=SignupOutput, status_code=status.HTTP_201_CREATED)
async def signup_(
    payload: SignupInput,
    request: Request, 
    session: AsyncSession = Depends(get_session)
) -> SignupOutput:
    if not payload.email and not payload.phone:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either 'email' or 'phone' must be provided",
        )

    return await signup(
        payload, 
        Context(
            config=request.app.state.config,
            session=session
        )
    )


@router_v1.post("/signin", response_model=SigninOutput)
async def signin_(
    payload: SigninInput, 
    request: Request, 
    session: AsyncSession = Depends(get_session)
) -> SigninOutput:
    if not payload.email and not payload.phone:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either 'email' or 'phone' must be provided",
        )

    return await signin(
        payload, 
        Context(
            config=request.app.state.config,
            session=session
        )
    )


@router_v1.post("/refresh", response_model=SigninOutput)
async def refresh_(
    payload: RefreshInput, 
    request: Request, 
    session: AsyncSession = Depends(get_session)
) -> SigninOutput:
    return await refresh_tokens(
        payload, 
        Context(
            config=request.app.state.config,
            session=session
        )
    )