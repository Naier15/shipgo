import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from internal.core.errors import NotFoundError, ValidationError
from internal.domain.documents import extract_document_type
from internal.interfaces.documents import FileInput

from internal.usecases.documents import (
    create_document,
    delete_document,
    get_document,
    update_document,
)


def make_file_input(filename="report.pdf", content_type="application/pdf", content=b"data"):
    return FileInput(filename=filename, content_type=content_type, content=content)


def make_doc(id=1, service_id=10, storage_path="services/10/abc_report.pdf"):
    d = MagicMock()
    d.id = id
    d.service_id = service_id
    d.feedback_id = None
    d.storage_path = storage_path
    return d


def make_upload_result(storage_path="services/10/abc_report.pdf", size=1024):
    return {"storage_path": storage_path, "size": size}


@pytest.fixture
def deps(session, minio):
    documents = AsyncMock()
    services = AsyncMock()
    storage = minio
    return session, documents, services, storage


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
    assert extract_document_type(filename) == expected


@pytest.mark.parametrize("filename", ["file.exe", "file.sh", "file.zip", "file", "noextension"])
def test_extract_document_type_invalid_raises_422(filename):
    with pytest.raises(ValueError):
        extract_document_type(filename)


# ---------------------------------------------------------------------------
# create_document
# ---------------------------------------------------------------------------

async def test_create_document_service_not_found_raises_404(deps):
    session, documents, services, storage = deps
    services.get = AsyncMock(return_value=None)

    with pytest.raises(NotFoundError):
        await create_document(
            service_id=99,
            title="Doc",
            primary=False,
            file=make_file_input(),
            services=services,
            documents=documents,
            file_controller=storage,
            transaction=session,
        )


async def test_create_document_invalid_extension_raises_422(deps):
    session, documents, services, storage = deps
    services.get = AsyncMock(return_value=MagicMock())

    with pytest.raises(ValidationError):
        await create_document(
            service_id=1,
            title="Doc",
            primary=False,
            file=make_file_input(filename="virus.exe"),
            services=services,
            documents=documents,
            file_controller=storage,
            transaction=session,
        )


async def test_create_document_empty_filename_raises_422(deps):
    session, documents, services, storage = deps
    with pytest.raises(ValidationError):
        await create_document(
            service_id=1,
            title="Doc",
            primary=False,
            file=make_file_input(filename=""),
            services=services,
            documents=documents,
            file_controller=storage,
            transaction=session,
        )


async def test_create_document_happy_path(deps):
    session, documents, services, storage = deps
    doc = make_doc(id=7)
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path="services/1/abc_report.pdf", size=512))
    services.get = AsyncMock(return_value=MagicMock())
    documents.create = AsyncMock(return_value=doc)

    result = await create_document(
        service_id=1,
        title="Report",
        primary=True,
        file=make_file_input(filename="report.pdf"),
        services=services,
        documents=documents,
        file_controller=storage,
        transaction=session,
    )

    assert result == 7
    storage.upload.assert_awaited_once()
    session.commit.assert_awaited_once()


async def test_create_document_db_fails_deletes_from_minio(deps):
    session, documents, services, storage = deps
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path="services/1/abc.pdf"))
    storage.delete_by_storage_path = AsyncMock()
    session.commit.side_effect = Exception("db error")
    services.get = AsyncMock(return_value=MagicMock())
    documents.create = AsyncMock(return_value=MagicMock(id=1))

    with pytest.raises(Exception, match="db error"):
        await create_document(
            service_id=1,
            title="Report",
            primary=False,
            file=make_file_input(filename="report.pdf"),
            services=services,
            documents=documents,
            file_controller=storage,
            transaction=session,
        )

    storage.delete_by_storage_path.assert_awaited_once_with("services/1/abc.pdf")


async def test_create_document_minio_cleanup_fails_silently_on_db_error(deps):
    session, documents, services, storage = deps
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path="services/1/abc.pdf"))
    storage.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    session.commit.side_effect = Exception("db error")
    services.get = AsyncMock(return_value=MagicMock())
    documents.create = AsyncMock(return_value=MagicMock(id=1))
    with pytest.raises(Exception, match="db error"):
        await create_document(
            service_id=1,
            title="Doc",
            primary=False,
            file=make_file_input(filename="report.pdf"),
            services=services,
            documents=documents,
            file_controller=storage,
            transaction=session,
        )

    storage.delete_by_storage_path.assert_awaited_once()


# ---------------------------------------------------------------------------
# update_document
# ---------------------------------------------------------------------------

async def test_update_document_not_found_raises_404(deps):
    session, documents, _, storage = deps
    documents.get = AsyncMock(return_value=None)
    with pytest.raises(NotFoundError):
        await update_document(
            document_id=99, 
            title="New", 
            primary=None, 
            file=None, 
            documents=documents, 
            file_controller=storage, 
            transaction=session
        )


async def test_update_document_nothing_to_update_raises_422(deps):
    session, documents, _, storage = deps
    documents.get = AsyncMock(return_value=make_doc())
    with pytest.raises(ValidationError):
        await update_document(
            document_id=1, 
            title=None, 
            primary=None, 
            file=None, 
            documents=documents, 
            file_controller=storage, 
            transaction=session
        )


async def test_update_document_empty_filename_raises_422(deps):
    session, documents, _, storage = deps
    documents.get = AsyncMock(return_value=make_doc())
    with pytest.raises(ValidationError):
        await update_document(
            document_id=1,
            title=None,
            primary=None,
            file=make_file_input(filename=""),
            documents=documents,
            file_controller=storage,
            transaction=session,
        )


async def test_update_document_happy_path_no_file(deps):
    session, documents, _, storage = deps
    documents.get = AsyncMock(return_value=make_doc(id=1))
    documents.update = AsyncMock(return_value=make_doc(id=1))
    result = await update_document(
        document_id=1,
        title="New Title",
        primary=True,
        file=None,
        documents=documents,
        file_controller=storage,
        transaction=session,
    )

    assert result == 1
    session.commit.assert_awaited_once()
    storage.upload.assert_not_called()


async def test_update_document_happy_path_with_new_file_deletes_old(deps):
    session, documents, _, storage = deps
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    storage.delete_by_storage_path = AsyncMock()
    documents.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=old_path))
    documents.update = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=new_path))

    result = await update_document(
        document_id=1,
        title=None,
        primary=None,
        file=make_file_input(filename="new.pdf"),
        documents=documents,
        file_controller=storage,
        transaction=session,
    )

    assert result == 1
    session.commit.assert_awaited_once()
    # Old file cleaned up after successful commit
    storage.delete_by_storage_path.assert_awaited_once_with(old_path)


async def test_update_document_db_fails_deletes_new_file(deps):
    session, documents, _, storage = deps
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    storage.delete_by_storage_path = AsyncMock()
    session.commit.side_effect = Exception("db fail")
    documents.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=old_path))
    documents.update = AsyncMock(return_value=MagicMock(id=1))

    with pytest.raises(Exception, match="db fail"):
        await update_document(
            document_id=1,
            title=None,
            primary=None,
            file=make_file_input(filename="new.pdf"),
            documents=documents,
            file_controller=storage,
            transaction=session,
        )

    # New file removed as compensation; old file NOT deleted
    storage.delete_by_storage_path.assert_awaited_once_with(new_path)


async def test_update_document_db_fails_minio_cleanup_fails_silently(deps):
    session, documents, _, storage = deps
    new_path = "services/10/new.pdf"
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    storage.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    session.commit.side_effect = Exception("db fail")
    documents.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path="services/10/old.pdf"))
    documents.update = AsyncMock(return_value=MagicMock(id=1))
    with pytest.raises(Exception, match="db fail"):
        await update_document(
            document_id=1,
            title=None,
            primary=None,
            file=make_file_input(filename="new.pdf"),
            documents=documents,
            file_controller=storage,
            transaction=session,
        )

    storage.delete_by_storage_path.assert_awaited_once_with(new_path)


async def test_update_document_old_file_cleanup_fails_silently(deps):
    session, documents, _, storage = deps
    old_path = "services/10/old.pdf"
    new_path = "services/10/new.pdf"
    storage.upload = AsyncMock(return_value=make_upload_result(storage_path=new_path))
    storage.delete_by_storage_path = AsyncMock(side_effect=Exception("minio down"))
    documents.get = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=old_path))
    documents.update = AsyncMock(return_value=make_doc(id=1, service_id=10, storage_path=new_path))
    result = await update_document(
        document_id=1,
        title=None,
        primary=None,
        file=make_file_input(filename="new.pdf"),
        documents=documents,
        file_controller=storage,
        transaction=session,
    )

    assert result == 1
    storage.delete_by_storage_path.assert_awaited_once_with(old_path)


# ---------------------------------------------------------------------------
# get_document
# ---------------------------------------------------------------------------

async def test_get_document_found(session):
    doc = make_doc(id=4)
    documents = AsyncMock()
    documents.get = AsyncMock(return_value=doc)
    with patch("internal.usecases.documents.DocumentR.model_validate", return_value=MagicMock(id=4)):
        result = await get_document(4, documents)
    assert result.id == 4


async def test_get_document_not_found_raises_404(session):
    documents = AsyncMock()
    documents.get = AsyncMock(return_value=None)
    with pytest.raises(NotFoundError):
        await get_document(99, documents)


async def test_delete_document_happy_path(session, minio):
    documents = AsyncMock()
    documents.get = AsyncMock(return_value=make_doc(id=1, storage_path="services/1/file.pdf"))
    documents.delete = AsyncMock(return_value=True)
    minio.delete_by_storage_path = AsyncMock()
    await delete_document(
        document_id=1, 
        documents=documents, 
        file_controller=minio, 
        transaction=session
    )
    session.commit.assert_awaited_once()
    minio.delete_by_storage_path.assert_awaited_once_with("services/1/file.pdf")