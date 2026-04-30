import os
from uuid import uuid4


ALLOWED_DOCUMENT_TYPES = {"png", "jpg", "pdf"}


def extract_document_type(filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower().lstrip(".")
    if ext == "jpeg":
        ext = "jpg"
    if ext not in ALLOWED_DOCUMENT_TYPES:
        raise ValueError("Document type not allowed")
    return ext


def build_storage_object_name(owner_id: int, filename: str) -> str:
    safe_name = os.path.basename(filename)
    return f"{owner_id}/{uuid4().hex}_{safe_name}"
