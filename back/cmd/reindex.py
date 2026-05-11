import asyncio

from cmd.runner import configure_database, postgres_session
from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from pkg.elasticsearch import Elastic, get_elastic


async def main() -> None:
    config = configure_database()

    Elastic.configure(config.elastic_url)
    elastic = get_elastic()

    try:
        async with postgres_session() as session:
            services = await ServiceAdapter(session).get_all_with_relations()
            count = await SearchAdapter(elastic).bulk_index_services(services)
            print(f"Indexed {count} service(s).")
    finally:
        await Elastic.close()


if __name__ == "__main__":
    asyncio.run(main())
