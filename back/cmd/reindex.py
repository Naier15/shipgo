import asyncio
import logging
from time import perf_counter
from urllib.parse import quote_plus

from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from internal.core.config import get_config, resolve_configs_env_path
from pkg.elasticsearch import get_elastic
from pkg.metrics import observe_cli_job
from pkg.postgres import postgres_session, Postgres
from pkg.logger.core import Logger

logger = logging.getLogger(__name__)


async def main() -> None:
    config = get_config(resolve_configs_env_path())
    Logger.configure(config.LOG_FILE, level=config.LOG_LEVEL)
    logger = Logger.get(__name__)
    logger.info("cmd configure database: host=%s db=%s", config.DB_HOST, config.DB_NAME)
    Postgres.configure(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}",
    )

    t0 = perf_counter()
    success = False
    indexed = 0
    loaded = 0

    logger.info("reindex started")

    elastic = get_elastic(config.elastic_url)

    try:
        async with postgres_session() as session:
            services = await ServiceAdapter(session).get_all_with_relations()
            loaded = len(services)
            logger.info("loaded services for reindex: count=%s", loaded)
            indexed = await SearchAdapter(elastic).bulk_index_services(services)
            logger.info("reindex finished: indexed=%s", indexed)
            print(f"Indexed {indexed} service(s).")
            success = True
    finally:
        await elastic.close()
        logger.info("reindex elastic connection closed")
        observe_cli_job(
            "reindex",
            duration_seconds=perf_counter() - t0,
            success=success,
            processed_indexed=indexed if success else None,
        )


if __name__ == "__main__":
    asyncio.run(main())
