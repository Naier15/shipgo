import asyncio
from urllib.parse import quote_plus

from internal.core.config import Config, get_config
from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from pkg.elasticsearch import Elastic, get_elastic
from pkg.postgres import Postgres, get_session


async def main() -> None:
    Config.configure("configs/.env")
    config = get_config()

    Postgres.configure(
        f"postgresql+asyncpg://{config.DB_USER}:{quote_plus(config.DB_PASS)}"
        f"@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}"
    )
    session = get_session()
    
    Elastic.configure(f"http://{config.ELASTIC_HOST}:9200")
    elastic = get_elastic()
    
    try:
        session = await anext(session)
        services = await ServiceAdapter(session).get_all_with_relations()
        count = await SearchAdapter(elastic).bulk_index_services(services)
        print(f"Indexed {count} service(s).")
    finally:
        await session.aclose()
        await Postgres.close()
        await Elastic.close()


if __name__ == "__main__":
    asyncio.run(main())
