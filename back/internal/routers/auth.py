import asyncio
import logging
import re
import secrets
from urllib.parse import urlparse

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import (
    get_clock,
    get_password_hasher,
    get_session_repo,
    get_supplier_repo,
    get_token_service,
    get_user_repo,
)
from internal.interfaces.auth import ClockInterface, PasswordHasherInterface, SessionRepoInterface, TokenServiceInterface, UserRepoInterface
from internal.interfaces.suppliers import SupplierRepoInterface
from pkg.postgres import get_session
from internal.dto.auth import CsrfR, SessionC, SessionR, SessionU, UserC
from internal.usecases.auth import logout as logout_user, refresh_tokens, refresh_tokens_by_user_id, signin, signup
from internal.core.errors import ApplicationError, ConflictError, UnauthorizedError, ValidationError
from internal.middleware.auth import (
    require_access_token,
    require_access_token_optional_including_expired,
)
from pkg.metrics import (
    record_auth_csrf_reject,
    record_auth_logout,
    record_auth_origin_reject,
    record_auth_refresh,
    record_auth_signin,
    record_auth_signup,
)
from internal.utils.turnstile import verify_turnstile_response

logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/auth",
    tags=["Auth"],
)

REFRESH_TOKEN_COOKIE_NAME = "refresh_token"
CSRF_COOKIE_NAME = "csrf_token"
CSRF_HEADER_NAME = "X-CSRF-Token"
AUTH_COOKIE_PATH = "/v1/auth"
CSRF_COOKIE_PATH = "/"


def _is_secure_request(request: Request) -> bool:
    forwarded_proto = request.headers.get("x-forwarded-proto")
    if forwarded_proto:
        return forwarded_proto.lower() == "https"
    return request.url.scheme == "https"


def _trusted_origins(request: Request) -> set[str]:
    config = request.app.state.config
    trusted = set(config.cors_origins)
    current_origin = f"{request.url.scheme}://{request.url.netloc}"
    trusted.add(current_origin)
    return trusted


def _extract_request_origin(request: Request) -> str | None:
    origin = request.headers.get("origin")
    if origin:
        return origin

    referer = request.headers.get("referer")
    if not referer:
        return None

    parsed = urlparse(referer)
    if not parsed.scheme or not parsed.netloc:
        return None
    return f"{parsed.scheme}://{parsed.netloc}"


def _verify_request_origin(request: Request) -> None:
    origin = _extract_request_origin(request)
    if origin is None:
        logger.warning("request origin validation failed: missing Origin/Referer")
        record_auth_origin_reject("missing")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Missing Origin/Referer header",
        )

    config = request.app.state.config
    if origin in _trusted_origins(request):
        return

    if config.CORS_ORIGIN_REGEX and re.match(config.CORS_ORIGIN_REGEX, origin):
        return

    logger.warning("request origin validation failed: untrusted origin=%s", origin)
    record_auth_origin_reject("untrusted")
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Untrusted request origin",
    )


def _verify_csrf(request: Request, csrf_cookie: str | None, csrf_header: str | None) -> None:
    _verify_request_origin(request)

    if not csrf_cookie or not csrf_header:
        logger.warning("csrf validation failed: token is missing")
        record_auth_csrf_reject("missing")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF token is required",
        )

    if not secrets.compare_digest(csrf_cookie, csrf_header):
        logger.warning("csrf validation failed: token mismatch")
        record_auth_csrf_reject("mismatch")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid CSRF token",
        )


def _auth_cookie_params(request: Request) -> dict[str, str | int | bool | None]:
    config = request.app.state.config
    return {
        "secure": _is_secure_request(request),
        "samesite": config.auth_cookie_samesite,
        "domain": config.auth_cookie_domain,
    }


def _set_auth_cookies(response: Response, request: Request, refresh_token: str) -> str:
    config = request.app.state.config
    cookie_params = _auth_cookie_params(request)
    max_age = config.JWT_REFRESH_TOKEN_EXPIRES_MIN * 60
    csrf_token = secrets.token_urlsafe(48)

    response.set_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        max_age=max_age,
        path=AUTH_COOKIE_PATH,
        **cookie_params,
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        max_age=max_age,
        path=CSRF_COOKIE_PATH,
        **cookie_params,
    )
    return csrf_token


def _set_csrf_cookie(response: Response, request: Request, csrf_token: str) -> None:
    config = request.app.state.config
    cookie_params = _auth_cookie_params(request)
    max_age = config.JWT_REFRESH_TOKEN_EXPIRES_MIN * 60
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        max_age=max_age,
        path=CSRF_COOKIE_PATH,
        **cookie_params,
    )


def _clear_auth_cookies(response: Response, request: Request) -> None:
    cookie_params = _auth_cookie_params(request)
    response.delete_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        path=AUTH_COOKIE_PATH,
        httponly=True,
        **cookie_params,
    )
    response.delete_cookie(
        key=CSRF_COOKIE_NAME,
        path=CSRF_COOKIE_PATH,
        httponly=False,
        **cookie_params,
    )

@router_v1.get("/check")
async def welcome(payload: dict = Depends(require_access_token)): 
    return {
        "message": "Welcome to Shipgo", 
        "token_data": payload
    }


@router_v1.get("/csrf", response_model=CsrfR, status_code=status.HTTP_200_OK)
async def csrf_(request: Request, response: Response) -> CsrfR:
    _verify_request_origin(request)
    csrf_token = secrets.token_urlsafe(48)
    _set_csrf_cookie(response, request, csrf_token)
    logger.info("csrf cookie issued")
    return CsrfR(csrf_token=csrf_token)

@router_v1.post("/signup", response_model=int, status_code=status.HTTP_201_CREATED)
async def signup_(
    payload: UserC,
    request: Request,
    users: UserRepoInterface = Depends(get_user_repo),
    suppliers: SupplierRepoInterface = Depends(get_supplier_repo),
    hasher: PasswordHasherInterface = Depends(get_password_hasher),
    session: AsyncSession = Depends(get_session),
) -> int:
    if not (payload.email or payload.phone):
        record_auth_signup(success=False, reason="missing_identifier")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Either 'email' or 'phone' must be provided",
        )

    try:
        user_id = await signup(
            payload=payload,
            users=users,
            suppliers=suppliers,
            hasher=hasher,
            uow=session,
        )
    except ConflictError:
        record_auth_signup(success=False, reason="conflict")
        raise
    except ValidationError:
        record_auth_signup(success=False, reason="validation")
        raise
    except ApplicationError:
        record_auth_signup(success=False, reason="other")
        raise

    record_auth_signup(success=True)
    logger.info("signup completed: user_id=%s", user_id)
    return user_id


@router_v1.post("/signin", response_model=SessionR)
async def signin_(
    payload: SessionC, 
    response: Response,
    request: Request,
    users: UserRepoInterface = Depends(get_user_repo),
    sessions: SessionRepoInterface = Depends(get_session_repo),
    tokens: TokenServiceInterface = Depends(get_token_service),
    hasher: PasswordHasherInterface = Depends(get_password_hasher),
    session: AsyncSession = Depends(get_session),
) -> SessionR:
    if not (payload.email or payload.phone):
        record_auth_signin(success=False, reason="missing_identifier")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Either 'email' or 'phone' must be provided",
        )

    config = request.app.state.config
    ts_secret = (config.TURNSTILE_SECRET_KEY or "").strip()
    if ts_secret:
        token = (payload.turnstile_token or "").strip()
        if not token:
            logger.warning("signin blocked: captcha token is missing")
            record_auth_signin(success=False, reason="captcha_required")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Captcha required",
            )
        forwarded = request.headers.get("x-forwarded-for")
        remote_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)
        ok = await asyncio.to_thread(verify_turnstile_response, ts_secret, token, remote_ip)
        if not ok:
            logger.warning("signin blocked: captcha verification failed")
            record_auth_signin(success=False, reason="captcha_failed")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Captcha verification failed",
            )

    try:
        session_data = await signin(
            payload=payload,
            users=users,
            sessions=sessions,
            tokens=tokens,
            hasher=hasher,
            uow=session,
        )
    except UnauthorizedError:
        record_auth_signin(success=False, reason="bad_credentials")
        raise

    csrf_token = _set_auth_cookies(response, request, session_data.refresh_token)
    record_auth_signin(success=True)
    logger.info("signin completed")
    return SessionR(
        access_token=session_data.access_token,
        expired_at=session_data.expired_at,
        csrf_token=csrf_token,
    )


@router_v1.post("/refresh", response_model=SessionR)
async def refresh_(
    request: Request,
    response: Response,
    users: UserRepoInterface = Depends(get_user_repo),
    sessions: SessionRepoInterface = Depends(get_session_repo),
    tokens: TokenServiceInterface = Depends(get_token_service),
    hasher: PasswordHasherInterface = Depends(get_password_hasher),
    clock: ClockInterface = Depends(get_clock),
    session: AsyncSession = Depends(get_session),
    refresh_token_cookie: str | None = Cookie(default=None, alias=REFRESH_TOKEN_COOKIE_NAME),
    csrf_cookie: str | None = Cookie(default=None, alias=CSRF_COOKIE_NAME),
    csrf_header: str | None = Header(default=None, alias=CSRF_HEADER_NAME),
    payload: dict | None = Depends(require_access_token_optional_including_expired),
) -> SessionR:
    session_data = None
    refresh_source = "none"
    try:
        if refresh_token_cookie:
            refresh_source = "cookie"
            _verify_csrf(request, csrf_cookie, csrf_header)
            logger.info("refresh requested by cookie")
            session_data = await refresh_tokens(
                payload=SessionU(refresh_token=refresh_token_cookie),
                users=users,
                sessions=sessions,
                tokens=tokens,
                hasher=hasher,
                clock=clock,
                uow=session,
            )
        elif payload is not None:
            refresh_source = "access_token"
            user_id = int(payload["sub"])
            logger.info("refresh requested by access token: user_id=%s", user_id)
            session_data = await refresh_tokens_by_user_id(
                user_id=user_id,
                users=users,
                sessions=sessions,
                tokens=tokens,
                hasher=hasher,
                clock=clock,
                uow=session,
            )
        else:
            record_auth_refresh(success=False, source="none")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token cookie or access token is required",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except UnauthorizedError:
        record_auth_refresh(success=False, source=refresh_source)
        raise

    csrf_token = _set_auth_cookies(response, request, session_data.refresh_token)
    record_auth_refresh(success=True, source=refresh_source)
    logger.info("refresh completed")
    return SessionR(
        access_token=session_data.access_token,
        expired_at=session_data.expired_at,
        csrf_token=csrf_token,
    )


@router_v1.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout_(
    request: Request,
    response: Response,
    payload: dict = Depends(require_access_token),
    sessions: SessionRepoInterface = Depends(get_session_repo),
    hasher: PasswordHasherInterface = Depends(get_password_hasher),
    session: AsyncSession = Depends(get_session),
    refresh_token_cookie: str | None = Cookie(default=None, alias=REFRESH_TOKEN_COOKIE_NAME),
    csrf_cookie: str | None = Cookie(default=None, alias=CSRF_COOKIE_NAME),
    csrf_header: str | None = Header(default=None, alias=CSRF_HEADER_NAME),
) -> None:
    try:
        _verify_csrf(request, csrf_cookie, csrf_header)

        user_id = int(payload["sub"])
        await logout_user(
            user_id=user_id,
            refresh_token_plain=refresh_token_cookie,
            sessions=sessions,
            hasher=hasher,
            uow=session,
        )
        _clear_auth_cookies(response, request)
        record_auth_logout(success=True)
        logger.info("logout completed: user_id=%s", user_id)
    except Exception:
        record_auth_logout(success=False)
        raise