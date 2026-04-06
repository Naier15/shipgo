import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import HTTPException, UploadFile

from internal.core.context import Context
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


# ---------------------------------------------------------------------------
# _extract_document_type
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("filename,expected", [
    ("file.pdf", "pdf"),
    ("image.jpg", "jpg"),
    ("image.jpeg", "jpg"),  # jpeg normalised to jpg
    ("image.PNG", "png"),
    ("doc.docx", "docx"),
    ("sheet.xlsx", "xlsx"),
    ("slides.pptx", "pptx"),
])
def test_extract_document_type_valid(filename, expected):
    assert _extract_document_type(filename) == expected


@pytest.mark.parametrize("filename", ["file.exe", "file.sh", "file.zip", "file"])
def test_extract_document_type_invalid_raises_422(filename):
    with pytest.raises(HTTPException) as exc_info:
        _extract_document_type(filename)
    assert exc_info.value.status_code == 422


def test_extract_document_type_no_extension_raises_422():
    with pytest.raises(HTTPException) as exc_info:
        _extract_document_type("noextension")
    assert exc_info.value.status_code == 422


# ---------------------------------------------------------------------------
# create_document
# ---------------------------------------------------------------------------

async def test_create_document_service_not_found_raises_404(session, minio):
    with patch("internal.usecases.documents.ServiceAdapter") as MockService:
        MockService.return_value.get = AsyncMock(return_value=None)

        with pytest.raises(HTTPException) as exc_info:
            await create_document(
                service_id=99,
                title="Doc",
                primary=False,
                file=make_upload_file(),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    assert exc_info.value.status_code == 404


async def test_create_document_invalid_extension_raises_422(session, minio):
    service = MagicMock()
    with patch("internal.usecases.documents.ServiceAdapter") as MockService:
        MockService.return_value.get = AsyncMock(return_value=service)

        with pytest.raises(HTTPException) as exc_info:
            await create_document(
                service_id=1,
                title="Doc",
                primary=False,
                file=make_upload_file(filename="virus.exe"),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    assert exc_info.value.status_code == 422


async def test_create_document_happy_path(session, minio):
    service = MagicMock()
    doc = make_doc(id=7)
    upload_result = make_upload_result(storage_path="services/1/abc_report.pdf", size=512)
    minio.upload_file = AsyncMock(return_value=upload_result)

    with patch("internal.usecases.documents.ServiceAdapter") as MockService, \
         patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockService.return_value.get = AsyncMock(return_value=service)
        MockDoc.return_value.create = AsyncMock(return_value=doc)

        result = await create_document(
            service_id=1,
            title="Report",
            primary=True,
            file=make_upload_file(filename="report.pdf"),
            context=Context(config=None, session=session, minio=minio, elastic=None),
        )

    assert result == 7
    minio.upload_file.assert_awaited_once()
    session.commit.assert_awaited_once()


async def test_create_document_db_fails_deletes_from_minio(session, minio):
    service = MagicMock()
    upload_result = make_upload_result(storage_path="services/1/abc.pdf")
    minio.upload_file = AsyncMock(return_value=upload_result)
    minio.delete_by_storage_path = AsyncMock()
    session.commit.side_effect = Exception("db error")

    with patch("internal.usecases.documents.ServiceAdapter") as MockService, \
         patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockService.return_value.get = AsyncMock(return_value=service)
        MockDoc.return_value.create = AsyncMock(return_value=MagicMock(id=1))

        with pytest.raises(Exception, match="db error"):
            await create_document(
                service_id=1,
                title="Report",
                primary=False,
                file=make_upload_file(filename="report.pdf"),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    minio.delete_by_storage_path.assert_awaited_once_with("services/1/abc.pdf")


async def test_create_document_empty_filename_raises_422(session, minio):
    with pytest.raises(HTTPException) as exc_info:
        await create_document(
            service_id=1,
            title="Doc",
            primary=False,
            file=make_upload_file(filename=""),
            context=Context(config=None, session=session, minio=minio, elastic=None),
        )
    assert exc_info.value.status_code == 422


# ---------------------------------------------------------------------------
# update_document
# ---------------------------------------------------------------------------

async def test_update_document_not_found_raises_404(session, minio):
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=None)

        with pytest.raises(HTTPException) as exc_info:
            await update_document(
                document_id=99,
                title="New",
                primary=None,
                file=None,
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    assert exc_info.value.status_code == 404


async def test_update_document_nothing_to_update_raises_422(session, minio):
    doc = make_doc()
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=doc)

        with pytest.raises(HTTPException) as exc_info:
            await update_document(
                document_id=1,
                title=None,
                primary=None,
                file=None,
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    assert exc_info.value.status_code == 422


async def test_update_document_happy_path_no_file(session, minio):
    doc = make_doc(id=1)
    updated = make_doc(id=1)

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=doc)
        repo.update = AsyncMock(return_value=updated)

        result = await update_document(
            document_id=1,
            title="New Title",
            primary=True,
            file=None,
            context=Context(config=None, session=session, minio=minio, elastic=None),
        )

    assert result == 1
    session.commit.assert_awaited_once()
    minio.upload_file.assert_not_called()


async def test_update_document_happy_path_with_new_file_deletes_old(session, minio):
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    doc = make_doc(id=1, service_id=10, storage_path=old_path)
    updated = make_doc(id=1, service_id=10, storage_path=new_path)
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock()

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=doc)
        repo.update = AsyncMock(return_value=updated)

        result = await update_document(
            document_id=1,
            title=None,
            primary=None,
            file=make_upload_file(filename="new.pdf"),
            context=Context(config=None, session=session, minio=minio, elastic=None),
        )

    assert result == 1
    session.commit.assert_awaited_once()
    # Old file cleaned up after successful commit
    minio.delete_by_storage_path.assert_awaited_once_with(old_path)


async def test_update_document_db_fails_deletes_new_file(session, minio):
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    doc = make_doc(id=1, service_id=10, storage_path=old_path)
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock()
    session.commit.side_effect = Exception("db fail")

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=doc)
        repo.update = AsyncMock(return_value=MagicMock(id=1))

        with pytest.raises(Exception, match="db fail"):
            await update_document(
                document_id=1,
                title=None,
                primary=None,
                file=make_upload_file(filename="new.pdf"),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    # New file removed as compensation; old file NOT deleted
    minio.delete_by_storage_path.assert_awaited_once_with(new_path)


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
        with pytest.raises(HTTPException) as exc_info:
            await get_document(99, session)
    assert exc_info.value.status_code == 404


# ---------------------------------------------------------------------------
# Silent failure paths
# ---------------------------------------------------------------------------

async def test_create_document_minio_cleanup_fails_silently_on_db_error(session, minio):
    service = MagicMock()
    upload_result = make_upload_result(storage_path="services/1/abc.pdf")
    minio.upload_file = AsyncMock(return_value=upload_result)
    minio.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    session.commit.side_effect = Exception("db error")

    with patch("internal.usecases.documents.ServiceAdapter") as MockService, \
         patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockService.return_value.get = AsyncMock(return_value=service)
        MockDoc.return_value.create = AsyncMock(return_value=MagicMock(id=1))

        # DB error propagates; minio cleanup error is swallowed
        with pytest.raises(Exception, match="db error"):
            await create_document(
                service_id=1,
                title="Doc",
                primary=False,
                file=make_upload_file(filename="report.pdf"),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    minio.delete_by_storage_path.assert_awaited_once()


async def test_update_document_empty_filename_raises_422(session, minio):
    doc = make_doc(id=1)
    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        MockDoc.return_value.get = AsyncMock(return_value=doc)
        with pytest.raises(HTTPException) as exc_info:
            await update_document(
                document_id=1,
                title=None,
                primary=None,
                file=make_upload_file(filename=""),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )
    assert exc_info.value.status_code == 422


async def test_update_document_db_fails_minio_cleanup_fails_silently(session, minio):
    new_path = "services/10/new.pdf"
    doc = make_doc(id=1, service_id=10, storage_path="services/10/old.pdf")
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    session.commit.side_effect = Exception("db fail")

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=doc)
        repo.update = AsyncMock(return_value=MagicMock(id=1))

        # DB error propagates; minio cleanup error is swallowed
        with pytest.raises(Exception, match="db fail"):
            await update_document(
                document_id=1,
                title=None,
                primary=None,
                file=make_upload_file(filename="new.pdf"),
                context=Context(config=None, session=session, minio=minio, elastic=None),
            )

    minio.delete_by_storage_path.assert_awaited_once_with(new_path)


async def test_update_document_old_file_cleanup_fails_silently(session, minio):
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    doc = make_doc(id=1, service_id=10, storage_path=old_path)
    updated = make_doc(id=1, service_id=10, storage_path=new_path)
    minio.upload_file = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    minio.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))

    with patch("internal.usecases.documents.DocumentAdapter") as MockDoc:
        repo = MockDoc.return_value
        repo.get = AsyncMock(return_value=doc)
        repo.update = AsyncMock(return_value=updated)

        # Old file cleanup failure must not propagate
        result = await update_document(
            document_id=1,
            title=None,
            primary=None,
            file=make_upload_file(filename="new.pdf"),
            context=Context(config=None, session=session, minio=minio, elastic=None),
        )

    assert result == 1
    minio.delete_by_storage_path.assert_awaited_once_with(old_path)
