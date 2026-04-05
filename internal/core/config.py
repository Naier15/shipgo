from dotenv import load_dotenv
from dataclasses import dataclass, field
from os import environ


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

    # Через запятую. С `allow_credentials=True` нельзя использовать "*".
    CORS_ORIGINS: str = field(
        default_factory=lambda: environ.get(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000",
        )
    )

    ELASTIC_HOST: str = field(
        default_factory=lambda: environ.get("ELASTIC_HOST", "elastic")
    )

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def DB_URL(self) -> str:
        return f"{self.DB_USER}:{self.DB_PASS}@{self.DB_HOST}:{self.DB_PORT}"

def get_config() -> Config:
    return Config()