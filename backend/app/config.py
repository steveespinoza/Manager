from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parent.parent / ".env", extra="ignore"
    )

    database_url: str
    secret_key: str = Field(min_length=32)
    admin_email: str = ""
    admin_password: str = ""
    cookie_secure: bool = False


@lru_cache
def get_settings() -> Settings:
    return Settings()
