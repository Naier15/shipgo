import json
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote_plus
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from elasticsearch import BadRequestError

from internal.core.config import Config, get_config
from internal.routers import add_routes
from pkg.elasticsearch import Elastic, SERVICES_INDEX, get_elastic
from pkg.logger import Logger
from pkg.minio import Minio, get_minio
from pkg.postgres import Postgres

_ELASTIC_INIT_PATH = Path(__file__).resolve().parents[2] / "configs" / "elastic_init.json"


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

    # Поиск
    Elastic.configure(f"http://{config.ELASTIC_HOST}:9200")
    es = get_elastic()
    with _ELASTIC_INIT_PATH.open(encoding="utf-8") as f:
        elastic_index = json.load(f)
    try:
        await es.indices.create(
            index=SERVICES_INDEX,
            settings=elastic_index["settings"],
            mappings=elastic_index["mappings"],
        )
    except BadRequestError as e:
        if e.error != "resource_already_exists_exception":
            raise

    yield

    await Postgres.close()
    await Elastic.close()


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