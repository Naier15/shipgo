import json
import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from internal.core.di import get_document_repo, get_feedback_repo, get_file_storage
from internal.interfaces import IFileController
from internal.interfaces.documents import DocumentRepoInterface, FileInput
from internal.interfaces.feedback import FeedbackRepoInterface
from internal.usecases.feedback import submit_feedback
from pkg.metrics import observe_feedback_attachments, record_feedback_submission
from pkg.postgres import get_session

logger = logging.getLogger(__name__)

router_v1 = APIRouter(
    prefix="/v1/feedback",
    tags=["Feedback"],
)


@router_v1.post("", status_code=status.HTTP_201_CREATED)
async def submit_feedback_(
    request: Request,
    feedback_repo: FeedbackRepoInterface = Depends(get_feedback_repo),
    documents: DocumentRepoInterface = Depends(get_document_repo),
    file_controller: IFileController = Depends(get_file_storage),
    session: AsyncSession = Depends(get_session),
) -> dict[str, int]:
    """Публичная отправка обращения со страницы «О нас» (текст + вложения в MinIO)."""
    form = await request.form()
    message_val = form.get("message")
    if message_val is None:
        logger.warning("feedback rejected: message is missing")
        record_feedback_submission(success=False, reason="missing_message")
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="message is required")
    message = message_val if isinstance(message_val, str) else str(message_val)

    titles_raw = form.get("titles")
    titles_str = titles_raw if isinstance(titles_raw, str) else "[]"
    titles_list: list[str] = []
    try:
        parsed = json.loads(titles_str)
        if isinstance(parsed, list):
            titles_list = [str(x) for x in parsed]
    except json.JSONDecodeError:
        logger.warning("feedback titles JSON parse failed, using empty titles")

    upload_items = form.getlist("files")
    logger.info("feedback received: attachments=%s", len(upload_items))
    files_with_titles: list[tuple[str, FileInput]] = []
    for index, upload in enumerate(upload_items):
        if not hasattr(upload, "read"):
            continue
        raw = await upload.read()
        title = titles_list[index] if index < len(titles_list) else ""
        filename = getattr(upload, "filename", "") or ""
        content_type = getattr(upload, "content_type", None)
        files_with_titles.append(
            (
                title,
                FileInput(
                    filename=filename,
                    content_type=content_type,
                    content=raw,
                ),
            )
        )

    try:
        feedback_id = await submit_feedback(
            body=message,
            files_with_titles=files_with_titles,
            feedback_repo=feedback_repo,
            documents=documents,
            storage=file_controller,
            transaction=session,
        )
    except Exception:
        record_feedback_submission(success=False, reason="internal")
        raise

    observe_feedback_attachments(len(files_with_titles))
    record_feedback_submission(success=True)
    logger.info("feedback created: id=%s attachments=%s", feedback_id, len(files_with_titles))
    return {"id": feedback_id}
