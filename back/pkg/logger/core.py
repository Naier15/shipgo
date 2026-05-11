from __future__ import annotations

import contextvars
import json
import logging
import sys
from datetime import UTC, datetime
from pathlib import Path

_request_id_ctx: contextvars.ContextVar[str] = contextvars.ContextVar("request_id", default="-")


class RequestIdFilter(logging.Filter):
    """Добавляет request_id в каждый лог-запись."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = _request_id_ctx.get()
        return True


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, object] = {
            "ts": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "request_id": getattr(record, "request_id", "-"),
        }
        if record.exc_info:
            payload["exc_info"] = self.formatException(record.exc_info)
        return json.dumps(payload, ensure_ascii=False)


class Logger:
    _is_configured: bool = False

    @classmethod
    def configure(
        cls,
        filename: str,
        level: int | str = logging.INFO,
        *,
        json_format: bool = True,
    ) -> None:
        file_path = Path(filename)
        file_path.parent.mkdir(parents=True, exist_ok=True)

        formatter: logging.Formatter = JsonFormatter()
        root_logger = logging.getLogger()

        if cls._is_configured:
            return

        root_logger.handlers.clear()
        root_logger.setLevel(cls._resolve_level(level))

        request_filter = RequestIdFilter()

        file_handler = logging.FileHandler(
            filename=str(file_path),
            encoding="utf-8",
        )
        file_handler.setFormatter(formatter)
        file_handler.addFilter(request_filter)
        root_logger.addHandler(file_handler)

        console = logging.StreamHandler(sys.stdout)
        console.setFormatter(formatter)
        console.addFilter(request_filter)
        root_logger.addHandler(console)

        logging.captureWarnings(True)
        cls._is_configured = True

    @classmethod
    def _resolve_level(cls, level: int | str) -> int:
        if isinstance(level, int):
            return level
        if not isinstance(level, str):
            return logging.INFO

        normalized = level.strip().upper()
        resolved = logging.getLevelNamesMapping().get(normalized)
        if isinstance(resolved, int):
            return resolved
        return logging.INFO

    @classmethod
    def set_request_id(cls, request_id: str | None) -> contextvars.Token[str]:
        return _request_id_ctx.set(request_id or "-")

    @classmethod
    def clear_request_id(cls, token: contextvars.Token[str]) -> None:
        _request_id_ctx.reset(token)

    @classmethod
    def get(cls, name: str | None = None) -> logging.Logger:
        return logging.getLogger(name)