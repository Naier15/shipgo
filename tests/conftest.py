import pytest
from unittest.mock import AsyncMock


@pytest.fixture
def session():
    s = AsyncMock()
    s.commit = AsyncMock()
    s.rollback = AsyncMock()
    return s


@pytest.fixture
def elastic():
    return AsyncMock()


@pytest.fixture
def minio():
    return AsyncMock()
