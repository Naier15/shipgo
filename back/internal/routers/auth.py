from fastapi import APIRouter, Body, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
import logging

from internal.core.context import Context
from pkg.postgres import get_session
from internal.auth.dto import SessionU, SessionC, SessionR, UserC
from internal.auth.usecases import logout as logout_user, refresh_tokens, signin, signup
from internal.middleware.auth import require_access_token

logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/auth",
    tags=["Auth"],
)

REFRESH_TOKEN_COOKIE_NAME = "refresh_token"

@router_v1.get("/check")
async def welcome(payload: dict = Depends(require_access_token)): 
    return {
        "message": "Welcome to Shipgo", 
        "token_data": payload
    }

@router_v1.post("/signup", response_model=int, status_code=status.HTTP_201_CREATED)
async def signup_(
    payload: UserC,
    request: Request, 
    session: AsyncSession = Depends(get_session)
) -> int:
    if not (payload.email or payload.phone):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Either 'email' or 'phone' must be provided",
        )

    return await signup(
        payload, 
        Context(
            config=request.app.state.config,
            session=session
        )
    )


@router_v1.post("/signin", response_model=SessionR)
async def signin_(
    payload: SessionC, 
    response: Response,
    request: Request, 
    session: AsyncSession = Depends(get_session)
) -> SessionR:
    if not (payload.email or payload.phone):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Either 'email' or 'phone' must be provided",
        )

    session_data = await signin(
        payload, 
        Context(
            config=request.app.state.config,
            session=session
        )
    )
    response.set_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        value=session_data.refresh_token,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        max_age=request.app.state.config.JWT_REFRESH_TOKEN_EXPIRES_MIN * 60,
        path="/",
    )
    return session_data


@router_v1.post("/refresh", response_model=SessionR)
async def refresh_(
    request: Request,
    response: Response,
    payload: SessionU | None = Body(default=None),
    session: AsyncSession = Depends(get_session),
    refresh_token_cookie: str | None = Cookie(default=None, alias=REFRESH_TOKEN_COOKIE_NAME),
) -> SessionR:
    refresh_token = payload.refresh_token if payload else refresh_token_cookie
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token is required",
        )

    session_data = await refresh_tokens(
        SessionU(refresh_token=refresh_token), 
        Context(
            config=request.app.state.config,
            session=session
        )
    )
    response.set_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        value=session_data.refresh_token,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        max_age=request.app.state.config.JWT_REFRESH_TOKEN_EXPIRES_MIN * 60,
        path="/",
    )
    return session_data


@router_v1.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout_(
    request: Request,
    response: Response,
    payload: dict = Depends(require_access_token),
    session: AsyncSession = Depends(get_session),
    refresh_token_cookie: str | None = Cookie(default=None, alias=REFRESH_TOKEN_COOKIE_NAME),
) -> None:
    user_id = int(payload["sub"])
    await logout_user(
        user_id,
        refresh_token_cookie,
        Context(
            config=request.app.state.config,
            session=session,
        ),
    )
    response.delete_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="lax",
        secure=request.url.scheme == "https",
    )