from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
import logging


logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix='/v1/auth',
    tags=['Auth']
)