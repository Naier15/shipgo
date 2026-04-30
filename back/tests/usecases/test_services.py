import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from internal.core.errors import NotFoundError
from internal.dto.service import ServiceC, ServiceU
from internal.usecases.services import (
    create_service,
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

    with patch("internal.usecases.services.ServiceAdapter") as MockRepo, \
         patch("internal.usecases.services.SearchAdapter") as MockSearch:
        MockRepo.return_value.create = AsyncMock(return_value=mock_service)
        mock_search = MockSearch.return_value
        mock_search.index_service = AsyncMock()

        result = await create_service(
            ServiceC(title="Title", description="Desc", supplier_id=1, category_id=1),
            session,
            elastic,
        )

    assert result == 5
    mock_search.index_service.assert_awaited_once_with(5, "Title", "Desc")
    session.commit.assert_awaited_once()


async def test_create_service_db_commit_fails_rollback_elastic(session, elastic):
    mock_service = make_service(id=3)
    session.commit.side_effect = Exception("db error")

    with patch("internal.usecases.services.ServiceAdapter") as MockRepo, \
         patch("internal.usecases.services.SearchAdapter") as MockSearch:
        MockRepo.return_value.create = AsyncMock(return_value=mock_service)
        mock_search = MockSearch.return_value
        mock_search.index_service = AsyncMock()
        mock_search.delete_service = AsyncMock()

        with pytest.raises(Exception, match="db error"):
            await create_service(
                ServiceC(title="T", supplier_id=1, category_id=1),
                session,
                elastic,
            )

        mock_search.delete_service.assert_awaited_once_with(3)


# ---------------------------------------------------------------------------
# update_service
# ---------------------------------------------------------------------------

async def test_update_service_happy_path(session, elastic):
    old = make_service(id=2, title="Old", description="OldDesc")
    updated = make_service(id=2, title="New", description="NewDesc")

    with patch("internal.usecases.services.ServiceAdapter") as MockRepo, \
         patch("internal.usecases.services.SearchAdapter") as MockSearch:
        repo = MockRepo.return_value
        repo.get = AsyncMock(return_value=old)
        repo.update = AsyncMock(return_value=updated)
        mock_search = MockSearch.return_value
        mock_search.index_service = AsyncMock()

        result = await update_service(2, ServiceU(title="New"), session, elastic)

    assert result == 2
    mock_search.index_service.assert_awaited_once_with(2, "New", "NewDesc")
    session.commit.assert_awaited_once()


async def test_update_service_not_found_raises_404(session, elastic):
    with patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockRepo.return_value.get = AsyncMock(return_value=None)

        with pytest.raises(NotFoundError) as exc_info:
            await update_service(-1, ServiceU(), session, elastic)

    assert str(exc_info.value) == "Service not found"


async def test_update_service_db_commit_fails_restores_old_elastic(session, elastic):
    old = make_service(id=7, title="OldTitle", description="OldDesc")
    updated = make_service(id=7, title="NewTitle", description="NewDesc")
    session.commit.side_effect = Exception("db fail")

    with patch("internal.usecases.services.ServiceAdapter") as MockRepo, \
         patch("internal.usecases.services.SearchAdapter") as MockSearch:
        repo = MockRepo.return_value
        repo.get = AsyncMock(return_value=old)
        repo.update = AsyncMock(return_value=updated)
        mock_search = MockSearch.return_value
        mock_search.index_service = AsyncMock()

        with pytest.raises(Exception, match="db fail"):
            await update_service(7, ServiceU(title="NewTitle"), session, elastic)

        # Should have been called twice: once with new data, once to restore old
        calls = mock_search.index_service.await_args_list
        assert len(calls) == 2
        # Second call restores old data
        assert calls[1].args == (7, "OldTitle", "OldDesc")


# ---------------------------------------------------------------------------
# search_services
# ---------------------------------------------------------------------------

async def test_search_services_returns_matched(session, elastic):
    svc = make_service(id=1)

    with patch("internal.usecases.services.SearchAdapter") as MockSearch, \
         patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockSearch.return_value.search_services = AsyncMock(return_value=[1])
        MockRepo.return_value.get_with_relations = AsyncMock(return_value=svc)

        with patch("internal.usecases.services.ServiceR.model_validate", return_value=MagicMock()):
            results = await search_services("query", session, elastic)

    assert len(results) == 1


async def test_search_services_empty_es_result_skips_db(session, elastic):
    with patch("internal.usecases.services.SearchAdapter") as MockSearch, \
         patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockSearch.return_value.search_services = AsyncMock(return_value=[])

        results = await search_services("query", session, elastic)

    assert results == []
    MockRepo.assert_not_called()


async def test_search_services_filters_none_db_results(session, elastic):
    with patch("internal.usecases.services.SearchAdapter") as MockSearch, \
         patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockSearch.return_value.search_services = AsyncMock(return_value=[1, 2])
        svc = make_service(id=1)
        MockRepo.return_value.get_with_relations = AsyncMock(side_effect=[svc, None])

        with patch("internal.usecases.services.ServiceR.model_validate", return_value=MagicMock()):
            results = await search_services("query", session, elastic)

    assert len(results) == 1


# ---------------------------------------------------------------------------
# get_service
# ---------------------------------------------------------------------------

async def test_get_service_found(session):
    svc = make_service(id=1)

    with patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockRepo.return_value.get_with_relations = AsyncMock(return_value=svc)
        with patch("internal.usecases.services.ServiceR.model_validate", return_value=MagicMock(id=1)):
            result = await get_service(1, session)

    assert result.id == 1


async def test_get_service_not_found_raises_404(session):
    with patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockRepo.return_value.get_with_relations = AsyncMock(return_value=None)

        with pytest.raises(NotFoundError) as exc_info:
            await get_service(99, session)

    assert str(exc_info.value) == "Service not found"


# ---------------------------------------------------------------------------
# get_services
# ---------------------------------------------------------------------------

async def test_get_services_delegates_to_adapter(session):
    svcs = [make_service(id=i) for i in range(3)]

    with patch("internal.usecases.services.ServiceAdapter") as MockRepo:
        MockRepo.return_value.get_some = AsyncMock(return_value=svcs)
        with patch("internal.usecases.services.ServiceR.model_validate", side_effect=lambda s: MagicMock(id=s.id)):
            results = await get_services(session, skip=0, limit=3, category_id=None)

    MockRepo.return_value.get_some.assert_awaited_once_with(
        skip=0,
        limit=3,
        category_ids=None,
        supplier_id=None,
    )
    assert len(results) == 3
