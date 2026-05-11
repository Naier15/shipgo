import asyncio
import logging

from cmd.runner import configure_database, postgres_session
from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from pkg.elasticsearch import Elastic, get_elastic

logger = logging.getLogger(__name__)


async def main() -> None:
    config = configure_database()
    logger.info("reindex started")

    Elastic.configure(config.elastic_url)
    elastic = get_elastic()

    try:
        async with postgres_session() as session:
            services = await ServiceAdapter(session).get_all_with_relations()
            logger.info("loaded services for reindex: count=%s", len(services))
            count = await SearchAdapter(elastic).bulk_index_services(services)
            logger.info("reindex finished: indexed=%s", count)
            print(f"Indexed {count} service(s).")
    finally:
        await Elastic.close()
        logger.info("reindex elastic connection closed")


if __name__ == "__main__":
    asyncio.run(main())
