from elasticsearch import AsyncElasticsearch

from pkg.elasticsearch import SERVICES_INDEX


class SearchAdapter:
    def __init__(self, client: AsyncElasticsearch) -> None:
        self._client = client

    async def index_service(self, service_id: int, title: str, description: str | None) -> None:
        await self._client.index(
            index=SERVICES_INDEX,
            id=service_id,
            document={
                "title":       title,
                "description": description or "",
            },
        )

    async def delete_service(self, service_id: int) -> None:
        await self._client.delete(index=SERVICES_INDEX, id=service_id, ignore_status=404)

    async def search_services(self, q: str, skip: int, limit: int) -> list[int]:
        res = await self._client.search(
            index=SERVICES_INDEX,
            from_=skip,
            size=limit,
            query={
                "multi_match": {
                    "query":  q,
                    "fields": ["title^2", "description"],
                }
            },
        )
        return [int(hit["_id"]) for hit in res["hits"]["hits"]]
