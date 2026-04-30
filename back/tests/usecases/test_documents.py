import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import UploadFile
from internal.core.errors import NotFoundError, ValidationError

from internal.usecases.documents import (
    _extract_document_type,
    create_document,
    get_document,
    update_document,
)


def make_upload_file(filename="report.pdf", content_type="application/pdf"):
    f = MagicMock(spec=UploadFile)
    f.filename = filename
    f.content_type = content_type
    f.read = AsyncMock(return_value=b"data")
    return f


def make_doc(id=1, service_id=10, storage_path="services/10/abc_report.pdf"):
    d = MagicMock()
    d.id = id
    d.service_id = service_id
    d.storage_path = storage_path
    return d


def make_upload_result(storage_path="services/10/abc_report.pdf", size=1024):
    return {"storage_path": storage_path, "size": size}


@pytest.fixture
def deps(session, minio):
    return session, minio


# ---------------------------------------------------------------------------
# _extract_document_type
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("filename,expected", [
    ("file.pdf", "pdf"),
    ("image.jpg", "jpg"),
    ("image.jpeg", "jpg"),  # jpeg normalised to jpg
    ("image.PNG", "png")
])
def test_extract_document_type_valid(filename, expected):
    assert _extract_document_type(filename) == expected


@pytest.mark.parametrize("filename", ["file.exe", "file.sh", "file.zip", "file", "noextension"])
def test_extract_document_type_invalid_raises_422(filename):
    with pytest.raises(ValidationError):
        _extract_document_type(filename)


# ---------------------------------------------------------------------------
# create_document
# ---------------------------------------------------------------------------

async def test_create_document_service_not_found_raises_404(deps):
    session, minio = deps
    with patch("internal.usecases.documents.ServiceAdapter") as MockService:
        MockService.return_value.get = AsyncMock(return_value=None)

        with pytest.raises(NotFoundError):
            await create_document(
                service_id=99, title="Doc", primary=False,
                file=make_upload_file(), session=session, storage=minio,
            )


async def test_create_document_invalid_extension_raises_422(deps):
    session, minio = deps
    with patch("internal.usecases.documents.ServiceAdapter") as MockService:
        MockService.return_value.get = AsyncMock(return_value=MagicMock())

        with pytest.raises(ValidationError):
            await create_document(
                service_id=1, title="Doc", primary=False,
                file=make_upload_file(filename="virus.exe"), session=session, storage=minio,
            )


async def test_create_document_empty_filename_raises_422(deps):
    session, minio = deps
    with pytest.raises(ValidationError):
        await create_document(
            service_id=1, title="Doc", primary=False,
            file=make_upload_file(filename=""), session=session, storage=minio,
        )


async def test_create_document_happy_path(deps):
    session, minio = deps
    doc = make_doc(id=7)
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path="services/1/abc_report.pdf", size=512))

    with patch("internal.usecases.documents.ServiceAdapter") as MockService, \
         patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockService.return_value.get = AsyncMock(return_value=MagicMock())
        MockDoc.return_value.create = AsyncMock(return_value=doc)

        result = await create_document(
            service_id=1, title="Report", primary=True,
            file=make_upload_file(filename="report.pdf"), session=session, storage=minio,
        )

    assert result == 7
    minio.upload_file.assert_awaited_once()
    session.commit.assert_awaited_once()


async def test_create_document_db_fails_deletes_from_minio(deps):
    session, minio = deps
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path="services/1/abc.pdf"))
    minio.delete_by_storage_path = AsyncMock()
    session.commit.side_effect = Exception("db error")

    with patch("internal.usecases.documents.ServiceAdapter") as MockService, \
         patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockService.return_value.get = AsyncMock(return_value=MagicMock())
        MockDoc.return_value.create = AsyncMock(return_value=MagicMock(id=1))

        with pytest.raises(Exception, match="db error"):
            await create_document(
                service_id=1, title="Report", primary=False,
                file=make_upload_file(filename="report.pdf"), session=session, storage=minio,
            )

    minio.delete_by_storage_path.assert_awaited_once_with("services/1/abc.pdf")


async def test_create_document_minio_cleanup_fails_silently_on_db_error(deps):
    session, minio = deps
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path="services/1/abc.pdf"))
    minio.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    session.commit.side_effect = Exception("db error")

    with patch("internal.usecases.documents.ServiceAdapter") as MockService, \
         patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockService.return_value.get = AsyncMock(return_value=MagicMock())
        MockDoc.return_value.create = AsyncMock(return_value=MagicMock(id=1))

        # DB error propagates; minio cleanup error is swallowed
        with pytest.raises(Exception, match="db error"):
            await create_document(
                service_id=1, title="Doc", primary=False,
                file=make_upload_file(filename="report.pdf"), session=session, storage=minio,
            )

    minio.delete_by_storage_path.assert_awaited_once()


# ---------------------------------------------------------------------------
# update_document
# ---------------------------------------------------------------------------

async def test_update_document_not_found_raises_404(deps):
    session, minio = deps
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=None)

        with pytest.raises(NotFoundError):
            await update_document(
                document_id=99, title="New", primary=None, file=None, session=session, storage=minio,
            )


async def test_update_document_nothing_to_update_raises_422(deps):
    session, minio = deps
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=make_doc())

        with pytest.raises(ValidationError):
            await update_document(
                document_id=1, title=None, primary=None, file=None, session=session, storage=minio,
            )


async def test_update_document_empty_filename_raises_422(deps):
    session, minio = deps
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=make_doc())
        with pytest.raises(ValidationError):
            await update_document(
                document_id=1, title=None, primary=None,
                file=make_upload_file(filename=""), session=session, storage=minio,
            )


async def test_update_document_happy_path_no_file(deps):
    session, minio = deps
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=make_doc(id=1))
        repo.update = AsyncMock(return_value=make_doc(id=1))

        result = await update_document(
            document_id=1, title="New Title", primary=True, file=None, session=session, storage=minio,
        )

    assert result == 1
    session.commit.assert_awaited_once()
    minio.upload_file.assert_not_called()


async def test_update_document_happy_path_with_new_file_deletes_old(deps):
    session, minio = deps
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock()

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=old_path))
        repo.update = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=new_path))

        result = await update_document(
            document_id=1, title=None, primary=None,
            file=make_upload_file(filename="new.pdf"), session=session, storage=minio,
        )

    assert result == 1
    session.commit.assert_awaited_once()
    # Old file cleaned up after successful commit
    minio.delete_by_storage_path.assert_awaited_once_with(old_path)


async def test_update_document_db_fails_deletes_new_file(deps):
    session, minio = deps
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock()
    session.commit.side_effect = Exception("db fail")

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=old_path))
        repo.update = AsyncMock(return_value=MagicMock(id=1))

        with pytest.raises(Exception, match="db fail"):
            await update_document(
                document_id=1, title=None, primary=None,
                file=make_upload_file(filename="new.pdf"), session=session, storage=minio,
            )

    # New file removed as compensation; old file NOT deleted
    minio.delete_by_storage_path.assert_awaited_once_with(new_path)


async def test_update_document_db_fails_minio_cleanup_fails_silently(deps):
    session, minio = deps
    new_path = "services/10/new.pdf"
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    session.commit.side_effect = Exception("db fail")

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path="services/10/old.pdf"))
        repo.update = AsyncMock(return_value=MagicMock(id=1))

        # DB error propagates; minio cleanup error is swallowed
        with pytest.raises(Exception, match="db fail"):
            await update_document(
                document_id=1, title=None, primary=None,
                file=make_upload_file(filename="new.pdf"), session=session, storage=minio,
            )

    minio.delete_by_storage_path.assert_awaited_once_with(new_path)


async def test_update_document_old_file_cleanup_fails_silently(deps):
    session, minio = deps
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=old_path))
        repo.update = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=new_path))

        # Old file cleanup failure must not propagate
        result = await update_document(
            document_id=1, title=None, primary=None,
            file=make_upload_file(filename="new.pdf"), session=session, storage=minio,
        )

    assert result == 1
    minio.delete_by_storage_path.assert_awaited_once_with(old_path)


# ---------------------------------------------------------------------------
# get_document
# ---------------------------------------------------------------------------

async def test_get_document_found(session):
    doc = make_doc(id=4)
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=doc)
        with patch("internal.usecases.documents.DocumentR.model_validate", return_value=MagicMock(id=4)):
            result = await get_document(4, session)
    assert result.id == 4


async def test_get_document_not_found_raises_404(session):
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=None)
        with pytest.raises(NotFoundError):
            await get_document(99, session)