from dotenv import load_dotenv
from dataclasses import dataclass, field
from os import environ


load_dotenv('configs/.env')

@dataclass
class Config: 
    DB_USER: str = field(default_factory=lambda: environ["DB_USER"])
    DB_PASS: str = field(default_factory=lambda: environ["DB_PASS"])
    DB_HOST: str = field(default_factory=lambda: environ["DB_HOST"])
    DB_PORT: str = field(default_factory=lambda: environ["DB_PORT"])

    DB_NAME: str = field(default_factory=lambda: environ["DB_NAME"])
    LOG_FILE: str = field(default_factory=lambda: environ.get("LOG_FILE", "test.log"))

    @property
    def DB_URL(self) -> str:
        return f"{self.DB_USER}:{self.DB_PASS}@{self.DB_HOST}:{self.DB_PORT}"

the_config = Config()