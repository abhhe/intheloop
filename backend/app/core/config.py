from functools import lru_cache
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_PLACEHOLDER = "dev-only-change-me-in-production-careeros-secret"


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    APP_NAME: str = "CareerOS API"
    APP_VERSION: str = "0.3.0"
    ENVIRONMENT: str = "development"
    DATABASE_URL: str = "sqlite:///./careeros.db"

    JWT_SECRET_KEY: str = DEV_JWT_PLACEHOLDER
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # Optional Supabase Storage for persistent private resume uploads in production
    SUPABASE_URL: str | None = None
    SUPABASE_SERVICE_ROLE_KEY: str | None = None
    SUPABASE_RESUME_BUCKET: str = "careeros-resumes"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.ENVIRONMENT.lower() == "production" and self.JWT_SECRET_KEY == DEV_JWT_PLACEHOLDER:
            raise ValueError("JWT_SECRET_KEY must be overridden with a strong secret in production.")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
