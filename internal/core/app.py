from contextlib import asynccontextmanager
from urllib.parse import quote_plus
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from internal.core.config import Config, get_config
from internal.routers import add_routes
from pkg.logger import Logger
from pkg.minio import Minio, get_minio
from pkg.postgres import Postgres


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Настройки окружения
    Config.configure('configs/.env')
    config = get_config()
    app.state.config = config
    
    # Логгирование
    Logger.configure(config.LOG_FILE)
    
    # База данных
    Postgres.configure(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}"
    )

    # База документов
    Minio.configure(
        endpoint=config.MINIO_URL,
        access_key=config.MINIO_ACCESS_KEY,
        secret_key=config.MINIO_SECRET_KEY,
    )
    minio = get_minio()
    await minio.check_bucket("services")
    await minio.check_bucket("suppliers")
    

    yield

    await Postgres.close()


def create_app() -> FastAPI:
    Config.configure('configs/.env')
    config = get_config()

    app = FastAPI(
        title='Shipgo', 
        version='0.0.1',
        lifespan=lifespan
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'PATCH'],
        allow_headers=['*'],
    )

    add_routes(app)
    return app