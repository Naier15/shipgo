import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from internal.dto.category import CategoryCU
from internal.usecases.categories import (
    create_category,
    get_categories,
    get_category,
    update_category,
)


def make_category(id=1, title="Logistics"):
    c = MagicMock()
    c.id = id
    c.title = title
    return c


async def test_get_categories_returns_all(session):
    cats = [make_category(id=i, title=f"Cat {i}") for i in range(3)]

    with patch("internal.usecases.categories.CategoryAdapter") as MockAdapter:
        MockAdapter.return_value.get_all = AsyncMock(return_value=cats)
        with patch("internal.usecases.categories.CategoryR.model_validate", side_effect=lambda c: MagicMock(id=c.id)):
            results = await get_categories(session)

    assert len(results) == 3


async def test_get_category_found(session):
    cat = make_category(id=2, title="Freight")

    with patch("internal.usecases.categories.CategoryAdapter") as MockAdapter:
        MockAdapter.return_value.get = AsyncMock(return_value=cat)
        with patch("internal.usecases.categories.CategoryR.model_validate", return_value=MagicMock(id=2)):
            result = await get_category(2, session)

    assert result.id == 2


async def test_get_category_not_found_raises_404(session):
    with patch("internal.usecases.categories.CategoryAdapter") as MockAdapter:
        MockAdapter.return_value.get = AsyncMock(return_value=None)

        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc_info:
            await get_category(99, session)

    assert exc_info.value.status_code == 404


async def test_create_category_commits_and_returns_id(session):
    cat = make_category(id=5)

    with patch("internal.usecases.categories.CategoryAdapter") as MockAdapter:
        MockAdapter.return_value.create = AsyncMock(return_value=cat)

        result = await create_category(CategoryCU(title="New"), session)

    assert result == 5
    session.commit.assert_awaited_once()


async def test_update_category_happy_path(session):
    cat = make_category(id=3)

    with patch("internal.usecases.categories.CategoryAdapter") as MockAdapter:
        MockAdapter.return_value.update = AsyncMock(return_value=cat)

        result = await update_category(3, CategoryCU(title="Updated"), session)

    assert result == 3
    session.commit.assert_awaited_once()


async def test_update_category_not_found_raises_404(session):
    with patch("internal.usecases.categories.CategoryAdapter") as MockAdapter:
        MockAdapter.return_value.update = AsyncMock(return_value=None)

        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc_info:
            await update_category(99, CategoryCU(title="X"), session)

    assert exc_info.value.status_code == 404
