import logging
from fastapi import APIRouter, Depends, Request

from internal.middleware.auth import AuthMiddleware


log = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="",
    tags=["Root"]
)

@router_v1.get("/")
async def welcome(request: Request):
    user_id = getattr(request.state, "user_id", None)
    log.info(f'Welcome endpoint worked for user_id={user_id}')
    return {"message": "Welcome to Shipgo", "user_id": user_id}