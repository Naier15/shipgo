from dotenv import load_dotenv
from dataclasses import dataclass, field
from os import environ


@dataclass
class Config: 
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

    @property
    def DB_URL(self) -> str:
        return f"{self.DB_USER}:{self.DB_PASS}@{self.DB_HOST}:{self.DB_PORT}"

def create_config(env_path: str) -> Config:
    load_dotenv(env_path)
    return Config()