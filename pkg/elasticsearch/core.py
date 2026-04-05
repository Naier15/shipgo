from typing import ClassVar

from elasticsearch import AsyncElasticsearch


SERVICES_INDEX = "services"


class Elastic:
    _client: ClassVar[AsyncElasticsearch | None] = None

    @classmethod
    def configure(cls, host: str) -> None:
        cls._client = AsyncElasticsearch(hosts=[host])

    @classmethod
    def get_client(cls) -> AsyncElasticsearch:
        if cls._client is None:
            raise RuntimeError("Elasticsearch is not configured. Call Elastic.configure() on startup.")
        return cls._client

    @classmethod
    async def close(cls) -> None:
        if cls._client is not None:
            await cls._client.close()
            cls._client = None
