from contextlib import asynccontextmanager
import asyncio
from time import perf_counter
from uuid import uuid4
from urllib.parse import quote_plus
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from elasticsearch import BadRequestError

from prometheus_fastapi_instrumentator import Instrumentator

from internal.adapters.error_mapping import to_http_exception
from internal.core.config import configure, get_config
from internal.core.errors import ApplicationError
from internal.usecases.service_stats import fetch_service_stats
from internal.routers import add_routes
from pkg.elasticsearch import Elastic, SERVICES_INDEX, get_elastic
from pkg.logger import Logger
from pkg.metrics import (
    init_build_info,
    observe_http_feedback_request_bytes,
    observe_http_feedback_response_bytes,
    record_application_error,
    set_http_inflight,
    set_service_stats,
)
from pkg.minio import Minio, get_minio
from pkg.postgres import Postgres
from pkg.dadata import DadataClient, get_dadata


ENV_PATH = "/configs/.env"
APP_VERSION = "1.0.0"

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


logger = Logger.get(__name__)

_SERVICE_STATS_REFRESH_SECONDS = 30


async def _refresh_service_stats_metrics() -> None:
    if Postgres.session_factory is None:
        return
    async with Postgres.session_factory() as session:
        total, active, service_ids = await fetch_service_stats(session)
    set_service_stats(total=total, active=active, service_ids=service_ids)


async def _service_stats_metrics_loop() -> None:
    while True:
        try:
            await _refresh_service_stats_metrics()
        except Exception:
            logger.exception("failed to refresh service stats metrics")
        await asyncio.sleep(_SERVICE_STATS_REFRESH_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Настройки окружения
    configure(ENV_PATH)
    config = get_config()
    app.state.config = config

    # Логгирование
    Logger.configure(config.LOG_FILE, level=config.LOG_LEVEL)
    init_build_info(version=APP_VERSION)
    logger.info("application startup initiated")
    logger.info("configuration loaded: db_host=%s minio_url=%s", config.DB_HOST, config.MINIO_URL)

    # База данных
    Postgres.configure(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}"
    )
    logger.info("postgres configured")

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
    logger.info("minio buckets verified")

    DadataClient.configure(token=config.DADATA_TOKEN, secret=config.DADATA_SECRET)
    logger.info("dadata configured")

    # Поиск
    Elastic.configure(config.elastic_url)
    es = get_elastic()
    try:
        await es.indices.create(
            index=SERVICES_INDEX,
            settings=ELASTIC_INDEX["settings"],
            mappings=ELASTIC_INDEX["mappings"],
        )
        logger.info("elasticsearch index %s created", SERVICES_INDEX)
    except BadRequestError as e:
        if e.error != "resource_already_exists_exception":
            logger.exception("failed to create elasticsearch index %s", SERVICES_INDEX)
            raise
        logger.info("elasticsearch index %s already exists", SERVICES_INDEX)

    await _refresh_service_stats_metrics()
    service_stats_task = asyncio.create_task(_service_stats_metrics_loop())

    try:
        yield
    finally:
        service_stats_task.cancel()
        try:
            await service_stats_task
        except asyncio.CancelledError:
            pass

    logger.info("application shutdown started")
    await Postgres.close()
    await Elastic.close()
    await DadataClient.close_instance()
    logger.info("application shutdown completed")


def create_app() -> FastAPI:
    configure(ENV_PATH)
    config = get_config()

    app = FastAPI(
        title="Shipgo",
        version=APP_VERSION,
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def request_logging_middleware(request: Request, call_next):
        request_id = request.headers.get("x-request-id") or str(uuid4())
        token = Logger.set_request_id(request_id)
        started_at = perf_counter()
        response = None
        set_http_inflight(1)
        if request.url.path == "/v1/feedback" and request.method == "POST":
            cl = request.headers.get("content-length")
            if cl and cl.isdigit():
                observe_http_feedback_request_bytes(int(cl))
        try:
            response = await call_next(request)
        except Exception:
            logger.exception("request failed: %s %s", request.method, request.url.path)
            raise
        finally:
            elapsed_ms = (perf_counter() - started_at) * 1000
            if response is not None and request.url.path == "/v1/feedback" and request.method == "POST":
                rc = response.headers.get("content-length")
                if rc and rc.isdigit():
                    observe_http_feedback_response_bytes(int(rc))
            logger.info(
                "request handled: method=%s path=%s status=%s duration_ms=%.2f",
                request.method,
                request.url.path,
                response.status_code if response is not None else "error",
                elapsed_ms,
            )
            set_http_inflight(-1)
            Logger.clear_request_id(token)

        response.headers["x-request-id"] = request_id
        return response

    @app.exception_handler(ApplicationError)
    async def application_error_handler(_: Request, exc: ApplicationError) -> JSONResponse:
        record_application_error(type(exc).__name__)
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