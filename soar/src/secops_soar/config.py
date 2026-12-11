from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="SOAR_", env_file=".env", extra="ignore")

    env: str = "development"
    app_name: str = "应急响应平台"
    database_url: str = "postgresql+asyncpg://secops:secops@localhost:5432/secops"
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"
    im_dry_run: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()

