import logging
from fastapi import APIRouter, Request


log = logging.getLogger(__name__)

router = APIRouter(
    prefix="",
    tags=["Root"],
)

@router.get("/")
async def welcome(request: Request):
    """
    Example protected endpoint that relies on AuthMiddleware.
    AuthMiddleware will validate the access token and set request.state.user_id.
    """
    user_id = getattr(request.state, "user_id", None)
    log.info("Welcome endpoint worked for user_id=%s", user_id)
    return {"message": "Welcome to Shipgo", "user_id": user_id}