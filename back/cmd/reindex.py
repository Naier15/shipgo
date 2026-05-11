import asyncio
import logging
from time import perf_counter

from cmd.runner import configure_database, postgres_session
from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from pkg.elasticsearch import Elastic, get_elastic
from pkg.metrics import observe_cli_job

logger = logging.getLogger(__name__)


async def main() -> None:
    config = configure_database()
    t0 = perf_counter()
    success = False
    indexed = 0
    loaded = 0

    logger.info("reindex started")

    Elastic.configure(config.elastic_url)
    elastic = get_elastic()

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
        await Elastic.close()
        logger.info("reindex elastic connection closed")
        observe_cli_job(
            "reindex",
            duration_seconds=perf_counter() - t0,
            success=success,
            processed_indexed=indexed if success else None,
        )


if __name__ == "__main__":
    asyncio.run(main())
