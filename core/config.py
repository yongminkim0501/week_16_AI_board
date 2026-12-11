from functools import lru_cache
from pathlib import Path
from urllib.parse import quote_plus

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "week_16_board"
    API_V1_STR: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    MARIADB_HOST: str = "127.0.0.1"
    MARIADB_PORT: int = Field(default=3306, ge=1, le=65535)
    MARIADB_USERNAME: str
    MARIADB_PASSWORD: SecretStr
    MARIADB_DATABASE: str

    MONGODB_HOST: str = "127.0.0.1"
    MONGODB_PORT: int = Field(default=27017, ge=1, le=65535)
    MONGODB_USERNAME: str
    MONGODB_PASSWORD: SecretStr
    MONGODB_DATABASE: str
    MONGODB_AUTH_SOURCE: str = "admin"

    @property
    def mariadb_url(self) -> URL:
        return URL.create(
            "mysql+asyncmy",
            username=self.MARIADB_USERNAME,
            password=self.MARIADB_PASSWORD.get_secret_value(),
            host=self.MARIADB_HOST,
            port=self.MARIADB_PORT,
            database=self.MARIADB_DATABASE,
            query={"charset": "utf8mb4"},
        )

    @property
    def mongodb_uri(self) -> str:
        username = quote_plus(self.MONGODB_USERNAME)
        password = quote_plus(self.MONGODB_PASSWORD.get_secret_value())
        auth_source = quote_plus(self.MONGODB_AUTH_SOURCE)
        return (
            f"mongodb://{username}:{password}@{self.MONGODB_HOST}:"
            f"{self.MONGODB_PORT}/?authSource={auth_source}"
        )

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
