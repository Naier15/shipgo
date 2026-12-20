from botocore.exceptions import EndpointConnectionError

from internal.core.errors import StorageUnavailableError
from internal.controllers.error_mapping import to_http_exception
from pkg.minio.errors import is_storage_unavailable


def test_is_storage_unavailable_endpoint_connection():
    assert is_storage_unavailable(EndpointConnectionError(endpoint_url="http://minio:9000"))


def test_is_storage_unavailable_nested_cause():
    root = ConnectionError("connection refused")
    wrapped = RuntimeError("failed")
    wrapped.__cause__ = root
    assert is_storage_unavailable(wrapped)


def test_storage_unavailable_maps_to_500():
    exc = to_http_exception(StorageUnavailableError("Storage is temporarily unavailable"))
    assert exc.status_code == 500
