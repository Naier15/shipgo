import logging
from fastapi import APIRouter


log = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="",
    tags=["Root"]
)

@router_v1.get("/")
async def welcome():    
    return {"message": "Welcome to Shipgo"}