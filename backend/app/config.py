from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central application configuration, loaded from environment / .env file."""

    openai_api_key: str = ""
    llm_model: str = "gpt-4o-mini"
    asr_model: str = "whisper-1"
    max_upload_mb: int = 100
    database_url: str = "sqlite:///./meetings.db"
    upload_dir: str = "uploads"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


@lru_cache
def get_settings() -> Settings:
    return Settings()
