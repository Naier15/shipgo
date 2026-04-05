import logging

from sqlalchemy.ext.asyncio import AsyncSession

from internal.adapters.search import SearchAdapter
from internal.adapters.service import Service as ServiceAdapter
from internal.dto.service import ServiceR
from pkg.elasticsearch import Elastic


logger = logging.getLogger(__name__)


async def search_services(
    q: str,
    session: AsyncSession,
    skip: int = 0,
    limit: int = 10,
) -> list[ServiceR]:
    search = SearchAdapter(Elastic.get_client())
    ids = await search.search_services(q, skip, limit)
    if not ids:
        return []
    repo = ServiceAdapter(session)
    services = [await repo.get_with_relations(id) for id in ids]
    return [ServiceR.model_validate(s) for s in services if s is not None]
