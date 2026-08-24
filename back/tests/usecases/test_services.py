import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from internal.core.errors import NotFoundError
from internal.dto.service import ServiceC, ServiceU
from pkg.cache.lru import AsyncLruCache
from internal.usecases.services import (
    SEARCH_CACHE_SIZE,
    ADMIN_OWNED_SERVICES_LIMIT,
    _search_cache_key,
    clear_search_services_cache,
    create_service,
    get_admin_owned_services,
    get_cached_search_services,
    get_service,
    get_services,
    search_services,
    update_service,
)


def make_service(id=1, title="Title", description="Desc", **kwargs):
    s = MagicMock()
    s.id = id
    s.title = title
    s.description = description
    for k, v in kwargs.items():
        setattr(s, k, v)
    return s


# ---------------------------------------------------------------------------
# create_service
# ---------------------------------------------------------------------------

async def test_create_service_happy_path(session, elastic):
    mock_service = make_service(id=5)
    repo = AsyncMock()
    repo.create = AsyncMock(return_value=mock_service)
    suppliers = AsyncMock()
    suppliers.get_by_user_id = AsyncMock(return_value=MagicMock(id=1))
    search = AsyncMock()
    search.index_service = AsyncMock()

    result = await create_service(
        ServiceC(title="Title", description="Desc", category_id=1),
        repo,
        search,
        session,
        user_id=10,
        suppliers=suppliers,
    )

    assert result == 5
    suppliers.get_by_user_id.assert_awaited_once_with(10)
    repo.create.assert_awaited_once()
    search.index_service.assert_awaited_once_with(5, "Title", "Desc")
    session.commit.assert_awaited_once()


async def test_create_service_db_commit_fails_rollback_elastic(session, elastic):
    mock_service = make_service(id=3)
    session.commit.side_effect = Exception("db error")
    repo = AsyncMock()
    repo.create = AsyncMock(return_value=mock_service)
    suppliers = AsyncMock()
    suppliers.get_by_user_id = AsyncMock(return_value=MagicMock(id=1))
    search = AsyncMock()
    search.index_service = AsyncMock()
    search.delete_service = AsyncMock()

    with pytest.raises(Exception, match="db error"):
        await create_service(
            ServiceC(title="T", category_id=1),
            repo,
            search,
            session,
            user_id=10,
            suppliers=suppliers,
        )

    search.delete_service.assert_awaited_once_with(3)


# ---------------------------------------------------------------------------
# update_service
# ---------------------------------------------------------------------------

async def test_update_service_happy_path(session, elastic):
    old = make_service(id=2, title="Old", description="OldDesc")
    updated = make_service(id=2, title="New", description="NewDesc")

    repo = AsyncMock()
    repo.get = AsyncMock(return_value=old)
    repo.update = AsyncMock(return_value=updated)
    search = AsyncMock()
    search.index_service = AsyncMock()

    result = await update_service(2, ServiceU(title="New"), repo, search, session)

    assert result == 2
    search.index_service.assert_awaited_once_with(2, "New", "NewDesc")
    session.commit.assert_awaited_once()


async def test_update_service_not_found_raises_404(session, elastic):
    repo = AsyncMock()
    repo.get = AsyncMock(return_value=None)
    search = AsyncMock()

    with pytest.raises(NotFoundError) as exc_info:
        await update_service(-1, ServiceU(), repo, search, session)

    assert str(exc_info.value) == "Service not found"


async def test_update_service_db_commit_fails_restores_old_elastic(session, elastic):
    old = make_service(id=7, title="OldTitle", description="OldDesc")
    updated = make_service(id=7, title="NewTitle", description="NewDesc")
    session.commit.side_effect = Exception("db fail")

    repo = AsyncMock()
    repo.get = AsyncMock(return_value=old)
    repo.update = AsyncMock(return_value=updated)
    search = AsyncMock()
    search.index_service = AsyncMock()

    with pytest.raises(Exception, match="db fail"):
        await update_service(7, ServiceU(title="NewTitle"), repo, search, session)

    # Should have been called twice: once with new data, once to restore old
    calls = search.index_service.await_args_list
    assert len(calls) == 2
    # Second call restores old data
    assert calls[1].args == (7, "OldTitle", "OldDesc")


# ---------------------------------------------------------------------------
# search_services
# ---------------------------------------------------------------------------

async def test_search_services_returns_matched(session, elastic):
    svc = make_service(id=1)
    repo = AsyncMock()
    repo.get_with_relations = AsyncMock(return_value=svc)
    search = AsyncMock()
    search.search_services = AsyncMock(return_value=[1])

    with patch("internal.usecases.services.ServiceR.model_validate", return_value=MagicMock()):
        results = await search_services("query", repo, search)

    assert len(results) == 1


async def test_search_services_empty_es_result_skips_db(session, elastic):
    repo = AsyncMock()
    search = AsyncMock()
    search.search_services = AsyncMock(return_value=[])
    results = await search_services("query", repo, search)

    assert results == []
    repo.get_with_relations.assert_not_called()


async def test_search_services_filters_none_db_results(session, elastic):
    repo = AsyncMock()
    search = AsyncMock()
    search.search_services = AsyncMock(return_value=[1, 2])
    svc = make_service(id=1)
    repo.get_with_relations = AsyncMock(side_effect=[svc, None])

    with patch("internal.usecases.services.ServiceR.model_validate", return_value=MagicMock()):
        results = await search_services("query", repo, search)

    assert len(results) == 1


async def test_search_services_es_connection_error_falls_back_to_list(session, elastic):
    from elastic_transport import ConnectionError as EsConnectionError

    repo = AsyncMock()
    repo.get_some = AsyncMock(return_value=[])
    search = AsyncMock()
    search.search_services = AsyncMock(side_effect=EsConnectionError("elastic down"))

    await search_services(
        "query",
        repo,
        search,
        skip=5,
        limit=20,
        category_ids=[1, 2],
    )

    search.search_services.assert_awaited_once_with("query", 5, 20)
    repo.get_some.assert_awaited_once_with(
        skip=5,
        limit=20,
        category_ids=[1, 2],
        supplier_id=None,
        user_id=None,
    )
    repo.get_with_relations.assert_not_called()


# ---------------------------------------------------------------------------
# get_cached_search_services
# ---------------------------------------------------------------------------

@pytest.fixture(autouse=True)
async def clear_search_cache():
    await clear_search_services_cache()
    yield
    await clear_search_services_cache()


async def test_async_lru_evicts_oldest():
    cache: AsyncLruCache[str, int] = AsyncLruCache(maxsize=2)
    await cache.set("a", 1)
    await cache.set("b", 2)
    await cache.get("a")
    await cache.set("c", 3)

    assert await cache.get("a") == 1
    assert await cache.get("b") is None
    assert await cache.get("c") == 3


def test_search_cache_key_normalizes_category_ids():
    assert _search_cache_key("q", 0, 10, [2, 1]) == _search_cache_key("q", 0, 10, [1, 2])


async def test_get_cached_search_services_hits_cache(session, elastic):
    repo = AsyncMock()
    search = AsyncMock()

    with patch(
        "internal.usecases.services.search_services",
        new_callable=AsyncMock,
        return_value=[],
    ) as search_uc:
        await get_cached_search_services("ship", repo, search)
        await get_cached_search_services("ship", repo, search)

    search_uc.assert_awaited_once()


async def test_get_cached_search_services_different_keys(session, elastic):
    repo = AsyncMock()
    search = AsyncMock()

    with patch(
        "internal.usecases.services.search_services",
        new_callable=AsyncMock,
        return_value=[],
    ) as search_uc:
        await get_cached_search_services("a", repo, search)
        await get_cached_search_services("b", repo, search)

    assert search_uc.await_count == 2


async def test_search_cache_evicts_after_max_size(session, elastic):
    repo = AsyncMock()
    search = AsyncMock()

    with patch(
        "internal.usecases.services.search_services",
        new_callable=AsyncMock,
        return_value=[],
    ) as search_uc:
        for i in range(SEARCH_CACHE_SIZE + 1):
            await get_cached_search_services(f"q{i}", repo, search)

        await get_cached_search_services("q0", repo, search)
        await get_cached_search_services(f"q{SEARCH_CACHE_SIZE}", repo, search)

    assert search_uc.await_count == SEARCH_CACHE_SIZE + 2


# ---------------------------------------------------------------------------
# get_service
# ---------------------------------------------------------------------------

async def test_get_service_found(session):
    svc = make_service(id=1)
    repo = AsyncMock()
    repo.get_with_relations = AsyncMock(return_value=svc)
    with patch("internal.usecases.services.ServiceR.model_validate", return_value=MagicMock(id=1)):
        result = await get_service(1, repo)

    assert result.id == 1


async def test_get_service_not_found_raises_404(session):
    repo = AsyncMock()
    repo.get_with_relations = AsyncMock(return_value=None)
    with pytest.raises(NotFoundError) as exc_info:
        await get_service(99, repo)

    assert str(exc_info.value) == "Service not found"


# ---------------------------------------------------------------------------
# get_services
# ---------------------------------------------------------------------------

async def test_get_services_delegates_to_adapter(session):
    svcs = [make_service(id=i) for i in range(3)]
    repo = AsyncMock()
    repo.get_some = AsyncMock(return_value=svcs)
    with patch("internal.usecases.services.ServiceR.model_validate", side_effect=lambda s: MagicMock(id=s.id)):
        results = await get_services(repo, skip=0, limit=3, category_id=None)

    repo.get_some.assert_awaited_once_with(
        skip=0,
        limit=3,
        category_ids=None,
        supplier_id=None,
        user_id=None,
    )
    assert len(results) == 3


async def test_get_admin_owned_services_filters_by_supplier_user_id(session):
    svcs = [make_service(id=1)]
    repo = AsyncMock()
    repo.get_some = AsyncMock(return_value=svcs)
    with patch("internal.usecases.services.ServiceR.model_validate", side_effect=lambda s: MagicMock(id=s.id)):
        results = await get_admin_owned_services(repo, user_id=7)

    repo.get_some.assert_awaited_once_with(
        skip=0,
        limit=ADMIN_OWNED_SERVICES_LIMIT,
        category_ids=None,
        supplier_id=None,
        user_id=7,
    )
    assert len(results) == 1
