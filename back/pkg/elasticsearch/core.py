from typing import ClassVar, Optional

from elasticsearch import AsyncElasticsearch


SERVICES_INDEX = "services"


class Elastic(AsyncElasticsearch):
    _host: ClassVar[str] = ""
    _instance: ClassVar[Elastic | None] = None

    @classmethod
    def configure(cls, host: str) -> None:
        cls._host = host

    def __init__(self) -> None:
        super().__init__(hosts=[self._host])

    async def close(self) -> None:
        if Elastic._instance is not None:
            await AsyncElasticsearch.close(Elastic._instance)
            Elastic._instance = None


def get_elastic(host: Optional[str] = None) -> Elastic:
    if not Elastic._host:
        if not host:
            raise RuntimeError("Elasticsearch is not configured. host parameter is required.")
        Elastic.configure(host)
    if Elastic._instance is None:
        Elastic._instance = Elastic()
    return Elastic._instance
