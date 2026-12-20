import os
from uuid import uuid4

from internal.core.errors import ArgumentError


ALLOWED_TYPES = {"png", "jpg", "pdf"}
SERVICES_BUCKET = "services"
FEEDBACK_BUCKET = "feedback"


class Document:
    def __init__(
        self,
        *,
        service_id: int | None = None,
        feedback_id: int | None = None,
    ) -> None:
        self.service_id = service_id
        self.feedback_id = feedback_id
        if not any(
            self.service_id, 
            self.feedback_id
        ):
            raise ArgumentError("Document must have either service or feedback owner")


    def has_single_owner(self) -> bool:
        """Источник: internal/models/document.py, ограничение ck_document_service_xor_feedback.
        Владелец ровно один: услуга или обращение.
        """
        has_service = self.service_id is not None
        has_feedback = self.feedback_id is not None
        return has_service ^ has_feedback

    def storage_bucket(self) -> str:
        """Источник: internal/usecases/documents.py, update_document
        и internal/domain/documents.py, DOCUMENTS_BUCKET / FEEDBACK_BUCKET.
        Создание файла услуги: internal/usecases/documents.py, create_document.
        Создание файла обращения: internal/usecases/feedback.py, submit_feedback.
        """
        if self.service_id is not None and self.feedback_id is None:
            return SERVICES_BUCKET
        if self.feedback_id is not None and self.service_id is None:
            return FEEDBACK_BUCKET
        raise ValueError("Document has no service or feedback owner")

    def storage_object_name(self, filename: str) -> str:
        """Источник: internal/usecases/documents.py, update_document.
        Ключ строится от id того владельца, который задан.
        """
        if self.service_id is not None and self.feedback_id is None:
            return build_storage_object_name(self.service_id, filename)
        if self.feedback_id is not None and self.service_id is None:
            return build_feedback_storage_object_name(self.feedback_id, filename)
        raise ValueError("Document has no service or feedback owner")

    @staticmethod
    def extract_type(filename: str) -> str:
        """Источник: internal/domain/documents.py, extract_document_type.
        Вызывается из internal/usecases/documents.py и internal/usecases/feedback.py.
        """
        return extract_document_type(filename)


def extract_document_type(filename: str) -> str:
    """Источник: internal/domain/documents.py, extract_document_type."""
    ext = os.path.splitext(filename)[1].lower().lstrip(".")
    if ext == "jpeg":
        ext = "jpg"
    if ext not in ALLOWED_TYPES:
        raise ValueError("Document type not allowed")
    return ext


def build_storage_object_name(owner_id: int, filename: str) -> str:
    """Источник: internal/domain/documents.py, build_storage_object_name."""
    safe_name = os.path.basename(filename)
    return f"{owner_id}/{uuid4().hex}_{safe_name}"


def build_feedback_storage_object_name(feedback_id: int, filename: str) -> str:
    """Источник: internal/domain/documents.py, build_feedback_storage_object_name.
    Ключ в bucket feedback: {feedback_id}/{uuid}_{имя_файла}.
    """
    safe_name = os.path.basename(filename)
    return f"{feedback_id}/{uuid4().hex}_{safe_name}"
