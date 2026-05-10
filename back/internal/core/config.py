from dotenv import load_dotenv
from dataclasses import dataclass, field
from os import environ


def _env_bool(name: str, default: bool) -> bool:
    raw = environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


@dataclass
class Config: 
    
    @classmethod
    def configure(cls, env_path: str) -> None:
        load_dotenv(env_path)

    DB_USER: str = field(default_factory=lambda: environ["DB_USER"])
    DB_PASS: str = field(default_factory=lambda: environ["DB_PASS"])
    DB_HOST: str = field(default_factory=lambda: environ["DB_HOST"])
    DB_PORT: str = field(default_factory=lambda: environ["DB_PORT"])

    DB_NAME: str = field(default_factory=lambda: environ["DB_NAME"])
    LOG_FILE: str = field(default_factory=lambda: environ.get("LOG_FILE", "test.log"))
    JWT_SECRET: str = field(default_factory=lambda: environ.get("JWT_SECRET", "CHANGE_ME"))
    JWT_ALGORITHM: str = field(default_factory=lambda: environ.get("JWT_ALGORITHM", "HS256"))
    JWT_ACCESS_TOKEN_EXPIRES_MIN: int = field(
        default_factory=lambda: int(environ.get("JWT_ACCESS_TOKEN_EXPIRES_MIN", "60")) # 1 hour
    )
    JWT_REFRESH_TOKEN_EXPIRES_MIN: int = field(
        default_factory=lambda: int(environ.get("JWT_REFRESH_TOKEN_EXPIRES_MIN", "20160")) # 14 days
    )

    MINIO_URL: str = field(
        default_factory=lambda: environ.get("MINIO_URL", "minio:9000")
    )
    MINIO_ACCESS_KEY: str = field(
        default_factory=lambda: environ.get("MINIO_ACCESS_KEY", "CHANGE_ME")
    )
    MINIO_SECRET_KEY: str = field(
        default_factory=lambda: environ.get("MINIO_SECRET_KEY", "CHANGE_ME")
    )
    MINIO_SECURE: bool = field(
        default_factory=lambda: _env_bool("MINIO_SECURE", False)
    )

    # Через запятую. С `allow_credentials=True` нельзя использовать "*".
    CORS_ORIGINS: str = field(
        default_factory=lambda: environ.get(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000",
        )
    )
    CORS_ORIGIN_REGEX: str = field(
        default_factory=lambda: environ.get(
            "CORS_ORIGIN_REGEX",
            r"^https?://(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$",
        )
    )

    ELASTIC_HOST: str = field(
        default_factory=lambda: environ.get("ELASTIC_HOST", "elastic")
    )
    ELASTIC_URL: str | None = field(
        default_factory=lambda: environ.get("ELASTIC_URL")
    )
    ELASTIC_SECURE: bool = field(
        default_factory=lambda: _env_bool("ELASTIC_SECURE", False)
    )

    TURNSTILE_SECRET_KEY: str = field(
        default_factory=lambda: environ.get("TURNSTILE_SECRET_KEY", "").strip()
    )

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def DB_URL(self) -> str:
        return f"{self.DB_USER}:{self.DB_PASS}@{self.DB_HOST}:{self.DB_PORT}"

    @property
    def elastic_url(self) -> str:
        if self.ELASTIC_URL:
            return self.ELASTIC_URL
        scheme = "https" if self.ELASTIC_SECURE else "http"
        return f"{scheme}://{self.ELASTIC_HOST}:9200"

def get_config() -> Config:
    return Config()