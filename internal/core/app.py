from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from internal.core.config import create_config
from internal.routers.root import router_v1 as root_r1
from internal.routers.auth import router_v1 as auth_r1
from internal.routers.orders import router_v1 as orders_r1
from internal.routers.categories import router_v1 as categories_r1
from pkg.logger import create_logger
from pkg.postgres import create_database, close_database
from urllib.parse import quote_plus


@asynccontextmanager
async def lifespan(app: FastAPI):
    config = create_config('configs/.env')
    create_logger(config.LOG_FILE)
    create_database(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}"
    )
    app.state.config = config

    yield

    await close_database()


def create_app() -> FastAPI:
    app = FastAPI(
        title='Shipgo', 
        version='1.0',
        lifespan=lifespan
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=['*'],
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'PATCH'],
        allow_headers=['*'],
    )

    app.include_router(root_r1)
    app.include_router(auth_r1)
    app.include_router(orders_r1)
    app.include_router(categories_r1)

    return app