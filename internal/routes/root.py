import logging
from fastapi import APIRouter


log = logging.getLogger(__name__)

router = APIRouter(
    prefix='',
    tags=['Root']
)

@router.get(f'/') 
async def welcome():
    log.info('Welcome endpoint worked')
    return f'Welcome to Shipgo'