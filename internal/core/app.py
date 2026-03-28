from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from internal.core.config import create_config
from internal.routers import add_routes
from pkg.logger import create_logger
from pkg.minio import get_minio, MinioSetting
from pkg.postgres import create_database, close_database
from urllib.parse import quote_plus


@asynccontextmanager
async def lifespan(app: FastAPI):
    config = create_config('configs/.env')
    app.state.config = config
    
    create_logger(config.LOG_FILE)
    
    create_database(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}"
    )

    MinioSetting.configure(
        endpoint=config.MINIO_URL,
        access_key=config.MINIO_ACCESS_KEY,
        secret_key=config.MINIO_SECRET_KEY,
    )
    minio = get_minio()
    minio.check_bucket("orders")

    yield

    await close_database()


def create_app() -> FastAPI:
    app = FastAPI(
        title='Shipgo', 
        version='0.0.1',
        lifespan=lifespan
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=['*'],
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'PATCH'],
        allow_headers=['*'],
    )

    add_routes(app)
    return app