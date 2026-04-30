from typing import ClassVar

from elasticsearch import AsyncElasticsearch


SERVICES_INDEX = "services"


class Elastic(AsyncElasticsearch):
    _host: ClassVar[str] = ""
    _instance: ClassVar[Elastic | None] = None

    @classmethod
    def configure(cls, host: str) -> None:
        cls._host = host

    def __init__(self) -> None:
        if not self._host:
            raise RuntimeError(
                "Elasticsearch is not configured. Call Elastic.configure() on startup."
            )
        super().__init__(hosts=[self._host])

    @classmethod
    async def close(cls) -> None:
        if cls._instance is not None:
            await AsyncElasticsearch.close(cls._instance)
            cls._instance = None


def get_elastic() -> Elastic:
    if not Elastic._host:
        raise RuntimeError("Elasticsearch is not configured. Call Elastic.configure() on startup.")
    if Elastic._instance is None:
        Elastic._instance = Elastic()
    return Elastic._instance
