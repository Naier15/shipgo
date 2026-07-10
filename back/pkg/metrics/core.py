"""Prometheus-метрики приложения (кроме OpenTelemetry)."""

from __future__ import annotations

import os
from typing import Literal

from prometheus_client import Counter, Gauge, Histogram, Info

_build_info_initialized = False

_DURATION_BUCKETS = (
    0.001,
    0.005,
    0.01,
    0.025,
    0.05,
    0.1,
    0.25,
    0.5,
    1.0,
    2.5,
    5.0,
    10.0,
    30.0,
)
_BYTES_BUCKETS = (
    256,
    1024,
    4096,
    16384,
    65536,
    262_144,
    1_048_576,
    5_242_880,
    10_485_760,
    52_428_800,
)
_ATTACHMENTS_BUCKETS = (0, 1, 2, 3, 5, 8, 13, 21)

_http_inflight = Gauge(
    "shipgo_http_requests_inflight",
    "Текущее число обрабатываемых HTTP-запросов",
)
_http_feedback_request_bytes = Histogram(
    "shipgo_http_feedback_request_size_bytes",
    "Размер тела POST /v1/feedback (Content-Length)",
    buckets=_BYTES_BUCKETS,
)
_http_feedback_response_bytes = Histogram(
    "shipgo_http_feedback_response_size_bytes",
    "Размер ответа POST /v1/feedback (Content-Length, если есть)",
    buckets=_BYTES_BUCKETS,
)

_auth_signin = Counter(
    "shipgo_auth_signin_total",
    "Попытки входа",
    ("result", "reason"),
)
_auth_refresh = Counter(
    "shipgo_auth_refresh_total",
    "Обновление сессии",
    ("result", "source"),
)
_auth_csrf_reject = Counter(
    "shipgo_auth_csrf_reject_total",
    "Отказ CSRF",
    ("reason",),
)
_auth_origin_reject = Counter(
    "shipgo_auth_origin_reject_total",
    "Отказ проверки Origin",
    ("reason",),
)
_auth_signup = Counter(
    "shipgo_auth_signup_total",
    "Регистрация",
    ("result", "reason"),
)
_auth_logout = Counter(
    "shipgo_auth_logout_total",
    "Выход из аккаунта",
    ("result",),
)

_feedback_submitted = Counter(
    "shipgo_feedback_submitted_total",
    "Отправка обратной связи",
    ("result", "reason"),
)
_feedback_attachments = Histogram(
    "shipgo_feedback_attachments_per_request",
    "Число вложений в одном обращении",
    buckets=_ATTACHMENTS_BUCKETS,
)

_db_query_seconds = Histogram(
    "shipgo_db_query_seconds",
    "Длительность SQL-запросов (asyncpg через SQLAlchemy)",
    buckets=_DURATION_BUCKETS,
)

_elastic_seconds = Histogram(
    "shipgo_elastic_operation_seconds",
    "Длительность операций Elasticsearch",
    ("operation",),
    buckets=_DURATION_BUCKETS,
)
_elastic_errors = Counter(
    "shipgo_elastic_errors_total",
    "Ошибки Elasticsearch",
    ("operation", "error_type"),
)

_minio_seconds = Histogram(
    "shipgo_minio_operation_seconds",
    "Длительность операций MinIO/S3",
    ("operation",),
    buckets=_DURATION_BUCKETS,
)
_minio_errors = Counter(
    "shipgo_minio_errors_total",
    "Ошибки MinIO/S3",
    ("operation", "error_type"),
)

_turnstile_verify = Counter(
    "shipgo_turnstile_verify_total",
    "Проверка Turnstile (siteverify)",
    ("result",),
)
_turnstile_seconds = Histogram(
    "shipgo_turnstile_verify_seconds",
    "Длительность запроса siteverify",
    buckets=_DURATION_BUCKETS,
)

_application_errors = Counter(
    "shipgo_application_errors_total",
    "Исключения ApplicationError до маппинга в HTTP",
    ("error_type",),
)

_cli_job_seconds = Histogram(
    "shipgo_cli_job_duration_seconds",
    "Длительность CLI-задач",
    ("job_name", "result"),
    buckets=_DURATION_BUCKETS,
)
_cli_job_processed = Counter(
    "shipgo_cli_job_processed_total",
    "Обработано сущностей в CLI",
    ("job_name", "kind"),
)

_phone_reveal = Counter(
    "shipgo_phone_reveal_total",
    "Показов номера телефона",
    ("service_id",),
)

_service_full_info = Counter(
    "shipgo_service_full_info_total",
    "Переход к услуге",
    ("service_id",),
)

_services_total = Gauge(
    "shipgo_services_total",
    "Количество всех услуг",
)
_services_active_total = Gauge(
    "shipgo_services_active_total",
    "Количество активных услуг",
)
_service_registry = Gauge(
    "shipgo_service_registry",
    "Реестр услуг для дашбордов",
    ("service_id",),
)

_build_info = Info("shipgo_build", "Версия и сборка приложения")


def init_build_info(*, version: str, commit: str | None = None) -> None:
    global _build_info_initialized
    if _build_info_initialized:
        return
    commit = commit or os.environ.get("GIT_COMMIT", os.environ.get("SOURCE_COMMIT", "unknown"))
    _build_info.info({"version": version, "commit": commit})
    _build_info_initialized = True


def set_http_inflight(delta: int) -> None:
    _http_inflight.inc(delta)


def observe_http_feedback_request_bytes(size: int) -> None:
    if size >= 0:
        _http_feedback_request_bytes.observe(size)


def observe_http_feedback_response_bytes(size: int) -> None:
    if size >= 0:
        _http_feedback_response_bytes.observe(size)


def record_auth_signin(*, success: bool, reason: str = "") -> None:
    if success:
        _auth_signin.labels(result="success", reason="none").inc()
    else:
        _auth_signin.labels(result="failure", reason=reason or "unknown").inc()


def record_auth_refresh(*, success: bool, source: str) -> None:
    result = "success" if success else "failure"
    _auth_refresh.labels(result=result, source=source).inc()


def record_auth_csrf_reject(reason: Literal["missing", "mismatch"]) -> None:
    _auth_csrf_reject.labels(reason=reason).inc()


def record_auth_origin_reject(reason: Literal["missing", "untrusted"]) -> None:
    _auth_origin_reject.labels(reason=reason).inc()


def record_auth_signup(*, success: bool, reason: str = "none") -> None:
    result = "success" if success else "failure"
    _auth_signup.labels(result=result, reason=reason if not success else "none").inc()


def record_auth_logout(*, success: bool) -> None:
    _auth_logout.labels(result="success" if success else "failure").inc()


def record_feedback_submission(*, success: bool, reason: str = "none") -> None:
    result = "success" if success else "failure"
    _feedback_submitted.labels(result=result, reason=reason if not success else "none").inc()


def observe_feedback_attachments(count: int) -> None:
    _feedback_attachments.observe(float(count))


def observe_db_query_seconds(seconds: float) -> None:
    if seconds >= 0:
        _db_query_seconds.observe(seconds)


def observe_elastic_operation_seconds(operation: str, seconds: float) -> None:
    if seconds >= 0:
        _elastic_seconds.labels(operation=operation).observe(seconds)


def record_elastic_error(operation: str, error_type: str) -> None:
    _elastic_errors.labels(operation=operation, error_type=error_type).inc()


def observe_minio_operation_seconds(operation: str, seconds: float) -> None:
    if seconds >= 0:
        _minio_seconds.labels(operation=operation).observe(seconds)


def record_minio_error(operation: str, error_type: str) -> None:
    _minio_errors.labels(operation=operation, error_type=error_type).inc()


def record_turnstile_verify(*, result: Literal["ok", "fail", "error"], duration_seconds: float) -> None:
    _turnstile_verify.labels(result=result).inc()
    if duration_seconds >= 0:
        _turnstile_seconds.observe(duration_seconds)


def record_application_error(error_type: str) -> None:
    _application_errors.labels(error_type=error_type).inc()


def record_phone_reveal(*, service_id: int) -> None:
    _phone_reveal.labels(service_id=str(service_id)).inc()


def record_service_full_info(*, service_id: int) -> None:
    _service_full_info.labels(service_id=str(service_id)).inc()


def set_service_stats(*, total: int, active: int, service_ids: list[int]) -> None:
    _services_total.set(total)
    _services_active_total.set(active)
    _service_registry._metrics.clear()
    for service_id in service_ids:
        sid = str(service_id)
        _service_registry.labels(service_id=sid).set(1)
        # inc(0) регистрирует серию в Prometheus, чтобы increase/rate не возвращали пустой ответ
        _phone_reveal.labels(service_id=sid).inc(0)
        _service_full_info.labels(service_id=sid).inc(0)


def observe_cli_job(
    job_name: str,
    *,
    duration_seconds: float,
    success: bool,
    processed_indexed: int | None = None,
    processed_inserted: int | None = None,
    processed_updated: int | None = None,
) -> None:
    result = "success" if success else "failure"
    _cli_job_seconds.labels(job_name=job_name, result=result).observe(max(duration_seconds, 0.0))
    if processed_indexed is not None and processed_indexed > 0:
        _cli_job_processed.labels(job_name=job_name, kind="indexed").inc(processed_indexed)
    if processed_inserted is not None and processed_inserted > 0:
        _cli_job_processed.labels(job_name=job_name, kind="inserted").inc(processed_inserted)
    if processed_updated is not None and processed_updated > 0:
        _cli_job_processed.labels(job_name=job_name, kind="updated").inc(processed_updated)
