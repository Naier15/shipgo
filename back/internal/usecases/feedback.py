import os

from internal.core.errors import ValidationError
from internal.domain.documents import FEEDBACK_BUCKET, build_feedback_storage_object_name, extract_document_type
from internal.interfaces import ITransactional, IFileController
from internal.interfaces.documents import DocumentRepoInterface, FileInput
from internal.interfaces.feedback import FeedbackRepoInterface


async def submit_feedback(
    *,
    body: str,
    files_with_titles: list[tuple[str, FileInput]],
    feedback_repo: FeedbackRepoInterface,
    documents: DocumentRepoInterface,
    file_controller: IFileController,
    transaction: ITransactional,
) -> int:
    text = body.strip()
    if not text:
        raise ValidationError("Message is required")

    uploaded_paths: list[str] = []
    try:
        fb = await feedback_repo.create(body=text)
        feedback_id = fb.id

        for title, file_input in files_with_titles:
            if not file_input.filename:
                continue
            try:
                doc_type = extract_document_type(file_input.filename)
            except ValueError as e:
                raise ValidationError(str(e)) from e
            display_title = title.strip() or os.path.basename(file_input.filename)
            object_name = build_feedback_storage_object_name(feedback_id, file_input.filename)
            upload = await file_controller.upload(
                bucket=FEEDBACK_BUCKET,
                object_name=object_name,
                content=file_input.content,
                content_type=file_input.content_type,
            )
            path = str(upload["storage_path"])
            uploaded_paths.append(path)
            await documents.create(
                service_id=None,
                feedback_id=feedback_id,
                title=display_title,
                type=doc_type,
                size=int(upload["size"]),
                primary=False,
                storage_path=path,
            )

        await transaction.commit()
        return feedback_id
    except Exception:
        await transaction.rollback()
        for path in uploaded_paths:
            try:
                await file_controller.delete_by_storage_path(path)
            except Exception:
                pass
        raise
