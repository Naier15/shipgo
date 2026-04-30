import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from internal.core.errors import ForbiddenError, NotFoundError
from internal.dto.supplier import SupplierC, SupplierU
from internal.usecases.suppliers import create_supplier, update_supplier


def make_supplier(id=1, created_by_user_id=10, phone=None):
    s = MagicMock()
    s.id = id
    s.created_by_user_id = created_by_user_id
    s.phone = phone
    return s


# ---------------------------------------------------------------------------
# create_supplier
# ---------------------------------------------------------------------------

async def test_create_supplier_formats_phone_and_sets_user_id(session):
    supplier = make_supplier(id=1)

    with patch("internal.usecases.suppliers.SupplierAdapter") as MockAdapter, \
         patch("internal.usecases.suppliers.format_phone", return_value="+79991234567") as mock_fmt:
        MockAdapter.return_value.create = AsyncMock(return_value=supplier)

        result = await create_supplier(SupplierC(title="LLC Test", phone="89991234567"), session, user_id=10)

    assert result == 1
    mock_fmt.assert_called_once_with("89991234567")
    call_kwargs = MockAdapter.return_value.create.call_args.kwargs
    assert call_kwargs["created_by_user_id"] == 10
    assert call_kwargs["phone"] == "+79991234567"
    session.commit.assert_awaited_once()


async def test_create_supplier_none_phone_passed_through(session):
    with patch("internal.usecases.suppliers.SupplierAdapter") as MockAdapter, \
         patch("internal.usecases.suppliers.format_phone", return_value=None) as mock_fmt:
        MockAdapter.return_value.create = AsyncMock(return_value=make_supplier(id=2))

        await create_supplier(SupplierC(title="LLC Test", phone=None), session, user_id=5)

    mock_fmt.assert_called_once_with(None)


# ---------------------------------------------------------------------------
# update_supplier
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("get_result,call_user_id,expected_exception", [
    (None, 1, NotFoundError),                                    # not found
    (make_supplier(id=1, created_by_user_id=10), 99, ForbiddenError),  # wrong owner
    (make_supplier(id=1, created_by_user_id=None), 1, ForbiddenError), # no owner
])
async def test_update_supplier_auth_errors(session, get_result, call_user_id, expected_exception):
    with patch("internal.usecases.suppliers.SupplierAdapter") as MockAdapter:
        MockAdapter.return_value.get = AsyncMock(return_value=get_result)

        with pytest.raises(expected_exception):
            await update_supplier(1, SupplierU(), session, user_id=call_user_id)


async def test_update_supplier_happy_path(session):
    with patch("internal.usecases.suppliers.SupplierAdapter") as MockAdapter, \
         patch("internal.usecases.suppliers.format_phone", return_value="+79990000000"):
        repo = MockAdapter.return_value
        repo.get = AsyncMock(return_value=make_supplier(id=1, created_by_user_id=10))
        repo.update = AsyncMock(return_value=make_supplier(id=1, created_by_user_id=10))

        result = await update_supplier(
            1, SupplierU(title="New Name", phone="89990000000"), session, user_id=10,
        )

    assert result == 1
    session.commit.assert_awaited_once()


async def test_update_supplier_formats_phone_on_update(session):
    with patch("internal.usecases.suppliers.SupplierAdapter") as MockAdapter, \
         patch("internal.usecases.suppliers.format_phone", return_value="+71112223333") as mock_fmt:
        repo = MockAdapter.return_value
        repo.get = AsyncMock(return_value=make_supplier(id=1, created_by_user_id=5))
        repo.update = AsyncMock(return_value=make_supplier(id=1))

        await update_supplier(1, SupplierU(phone="81112223333"), session, user_id=5)

    mock_fmt.assert_called_once_with("81112223333")
    assert repo.update.call_args.kwargs["phone"] == "+71112223333"
