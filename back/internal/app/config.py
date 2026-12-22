"""Настройки приложения: один источник правды через Pydantic Settings."""

from __future__ import annotations
from typing import ClassVar
from dotenv import load_dotenv
import os

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Config(BaseSettings):
    """
    Поля читаются из переменных окружения (имена как в `.env`).
    `configure(path)` дополнительно подхватывает файл через `python-dotenv`.
    """

    _instance: ClassVar[Config | None] = None
    _env_path: ClassVar[str | None] = None

    model_config = SettingsConfigDict(
        extra="ignore",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    DB_USER: str
    DB_PASS: str
    DB_HOST: str
    DB_PORT: str = "5432"
    DB_NAME: str

    LOG_FILE: str = "test.log"
    LOG_LEVEL: str = "INFO"

    JWT_SECRET: str = "CHANGE_ME"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRES_MIN: int = 60
    JWT_REFRESH_TOKEN_EXPIRES_MIN: int = 20160

    MINIO_URL: str = "minio:9000"
    MINIO_ACCESS_KEY: str = "CHANGE_ME"
    MINIO_SECRET_KEY: str = "CHANGE_ME"
    MINIO_SECURE: bool = False

    AUTH_COOKIE_DOMAIN: str = Field(
        default="",
        description="Optional cookie Domain (e.g. .shipgo.ru) for refresh/csrf on API host.",
    )
    AUTH_COOKIE_SAMESITE: str = Field(default="lax")

    CORS_ORIGINS: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
    )
    CORS_ORIGIN_REGEX: str = Field(
        default=(
            r"^https?://(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|"
            r"192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$"
        ),
    )

    ELASTIC_HOST: str = "elastic"
    ELASTIC_URL: str | None = None
    ELASTIC_SECURE: bool = False

    TURNSTILE_SECRET_KEY: str = ""

    DADATA_TOKEN: str = ""
    DADATA_SECRET: str = ""

    @field_validator("ELASTIC_URL", mode="before")
    @classmethod
    def empty_elastic_url(cls, value: object) -> str | None:
        if value is None or value == "":
            return None
        if isinstance(value, str):
            return value
        return None

    @field_validator("TURNSTILE_SECRET_KEY", mode="before")
    @classmethod
    def strip_turnstile(cls, value: object) -> str:
        if isinstance(value, str):
            return value.strip()
        return ""

    @field_validator("LOG_LEVEL", mode="before")
    @classmethod
    def normalize_log_level(cls, value: object) -> str:
        if not isinstance(value, str):
            return "INFO"
        normalized = value.strip().upper()
        if not normalized:
            return "INFO"
        return normalized

    @property
    def cors_origins(self) -> list[str]:
        return [part.strip() for part in self.CORS_ORIGINS.split(",") if part.strip()]

    @property
    def auth_cookie_domain(self) -> str | None:
        value = self.AUTH_COOKIE_DOMAIN.strip()
        return value or None

    @property
    def auth_cookie_samesite(self) -> str:
        value = self.AUTH_COOKIE_SAMESITE.strip().lower()
        if value in {"lax", "strict", "none"}:
            return value
        return "lax"

    @property
    def DB_URL(self) -> str:
        return f"{self.DB_USER}:{self.DB_PASS}@{self.DB_HOST}:{self.DB_PORT}"

    @property
    def elastic_url(self) -> str:
        if self.ELASTIC_URL:
            return self.ELASTIC_URL
        scheme = "https" if self.ELASTIC_SECURE else "http"
        return f"{scheme}://{self.ELASTIC_HOST}:9200"

    @classmethod
    def configure(cls, env_path: str) -> None:
        """Загрузить `.env` и собрать экземпляр настроек."""
        load_dotenv(env_path)
        cls._env_path = env_path
        cls._instance = cls()


def get_config() -> Config:
    """Экземпляр настроек. При первом вызове с `env_path` сам вызывает `configure`."""
    env_path = _resolve_configs_env_path()
    if not Config._env_path:
        if not env_path:
            raise ValueError("get_config method requires env_path parameter.")
        
        Config.configure(env_path)

    if not Config._instance:
        Config._instance = Config()
    return Config._instance


def _resolve_configs_env_path() -> str:
    """
    Возвращает путь к первому существующему файлу из списка кандидатов.

    Порядок:
    1. `/configs/.env` — типичный mount в Docker Compose (`../configs:/configs`).
    2. `<корень репозитория>/configs/.env` — относительно расположения `cmd/env.py` (два уровня вверх от `back/cmd/`).
    3. `configs/.env` — относительно текущей рабочей директории (запуск из корня mono-repo).
    """
    here = os.path.dirname(os.path.abspath(__file__))
    repo_configs = os.path.join(here, "..", "..", "configs", ".env")
    repo_configs = os.path.abspath(repo_configs)

    candidates = [
        "/configs/.env",
        repo_configs,
        "configs/.env",
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError(
        "Не найден configs/.env. Ожидается один из путей: "
        + ", ".join(candidates),
    )