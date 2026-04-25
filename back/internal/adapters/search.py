from elasticsearch import NotFoundError

from pkg.elasticsearch import SERVICES_INDEX, Elastic


class SearchAdapter:
    def __init__(self, client: Elastic) -> None:
        self._client = client

    async def index_service(self, service_id: int, title: str, description: str | None) -> None:
        await self._client.index(
            index=SERVICES_INDEX,
            id=service_id,
            document={
                "id": service_id,
                "title": title,
                "description": description or "",
            },
        )

    async def delete_service(self, service_id: int) -> None:
        try:
            await self._client.delete(index=SERVICES_INDEX, id=service_id)
        except NotFoundError:
            return

    async def bulk_index_services(self, services) -> int:
        if not services:
            return 0
        operations = []
        for s in services:
            operations.append({"index": {"_index": SERVICES_INDEX, "_id": s.id}})
            operations.append({"id": s.id, "title": s.title, "description": s.description or ""})
        res = await self._client.bulk(operations=operations)
        return sum(1 for item in res["items"] if "error" not in item.get("index", {}))

    async def search_services(self, q: str, skip: int, limit: int) -> list[int]:
        res = await self._client.search(
            index=SERVICES_INDEX,
            from_=skip,
            size=limit,
            query={
                "multi_match": {
                    "query": q,
                    "fields": [
                        "title.ru^2",
                        "title.en^2",
                        "description.ru",
                        "description.en",
                    ],
                    "fuzziness": 2,
                    "prefix_length": 1,
                }
            },
        )
        return [int(hit["_id"]) for hit in res["hits"]["hits"]]
