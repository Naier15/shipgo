from contextlib import asynccontextmanager
from urllib.parse import quote_plus
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from elasticsearch import BadRequestError

from prometheus_fastapi_instrumentator import Instrumentator

from internal.adapters.error_mapping import to_http_exception
from internal.core.config import Config, get_config
from internal.core.errors import ApplicationError
from internal.routers import add_routes
from pkg.elasticsearch import Elastic, SERVICES_INDEX, get_elastic
from pkg.logger import Logger
from pkg.minio import Minio, get_minio
from pkg.postgres import Postgres


ENV_PATH = '/configs/.env'

ELASTIC_INDEX = {
    "settings": {
        "analysis": {
            "analyzer": {
                "ru": {
                    "type": "custom",
                    "tokenizer": "standard",
                    "filter": [
                        "lowercase",
                        "russian_stop",
                        "russian_stemmer"
                    ]
                },
                "en": {
                    "type": "custom",
                    "tokenizer": "standard",
                    "filter": [
                        "lowercase",
                        "english_stop",
                        "english_stemmer"
                    ]
                }
            },
            "filter": {
                "russian_stop": {
                    "type": "stop",
                    "stopwords": "_russian_"
                },
                "russian_stemmer": {
                    "type": "stemmer",
                    "language": "russian"
                },
                "english_stop": {
                    "type": "stop",
                    "stopwords": "_english_"
                },
                "english_stemmer": {
                    "type": "stemmer",
                    "language": "english"
                }
            }
        }
    },
    "mappings": {
        "properties": {
            "id": {
                "type": "integer"
            },
            "title": {
                "type": "text",
                "fields": {
                    "ru": {
                        "type": "text",
                        "analyzer": "ru"
                    },
                    "en": {
                        "type": "text",
                        "analyzer": "en"
                    },
                    "keyword": {
                        "type": "keyword",
                        "ignore_above": 256
                    }
                }
            },
            "description": {
                "type": "text",
                "fields": {
                    "ru": {
                        "type": "text",
                        "analyzer": "ru"
                    },
                    "en": {
                        "type": "text",
                        "analyzer": "en"
                    }
                }
            }
        }
    }
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Настройки окружения
    Config.configure(ENV_PATH)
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
    minio_secure = config.MINIO_SECURE
    if config.MINIO_URL.startswith("http://"):
        minio_secure = False
    elif config.MINIO_URL.startswith("https://"):
        minio_secure = True

    Minio.configure(
        endpoint=config.MINIO_URL,
        access_key=config.MINIO_ACCESS_KEY,
        secret_key=config.MINIO_SECRET_KEY,
        secure=minio_secure,
    )
    minio = get_minio()
    await minio.check_bucket("services")
    await minio.check_bucket("suppliers")
    await minio.check_bucket("feedback")

    # Поиск
    Elastic.configure(config.elastic_url)
    es = get_elastic()
    try:
        await es.indices.create(
            index=SERVICES_INDEX,
            settings=ELASTIC_INDEX["settings"],
            mappings=ELASTIC_INDEX["mappings"],
        )
    except BadRequestError as e:
        if e.error != "resource_already_exists_exception":
            raise

    yield

    await Postgres.close()
    await Elastic.close()


def create_app() -> FastAPI:
    Config.configure(ENV_PATH)
    config = get_config()

    app = FastAPI(
        title='Shipgo', 
        version='0.0.1',
        lifespan=lifespan
    )

    @app.exception_handler(ApplicationError)
    async def application_error_handler(_: Request, exc: ApplicationError) -> JSONResponse:
        http_exc = to_http_exception(exc)
        return JSONResponse(
            status_code=http_exc.status_code,
            content={"detail": http_exc.detail},
            headers=http_exc.headers,
        )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_origin_regex=config.CORS_ORIGIN_REGEX,
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allow_headers=['*'],
    )

    add_routes(app)
    Instrumentator().instrument(app).expose(app)
    return app