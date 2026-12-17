"""Application settings. This is the only module that reads environment variables."""

from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

CsvList = Annotated[list[str], NoDecode]


def _split_csv(value: object) -> object:
    if isinstance(value, str):
        return [item.strip() for item in value.split(",") if item.strip()]
    return value


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Core
    archlink_api_key: SecretStr = Field(min_length=16)
    database_url: str = "sqlite:///./archlink.db"
    public_base_url: str = "http://localhost:8000"
    environment: Literal["development", "production", "test"] = "development"
    docs_enabled: bool = True
    cors_origins: CsvList = ["http://localhost:3000"]
    log_level: str = "info"
    root_redirect_url: str | None = None
    shortcode_length: int = Field(default=7, ge=5, le=16)
    blocked_domains: CsvList = []
    run_migrations_on_startup: bool = False

    # Rate limiting (`limits` syntax, e.g. "20/minute")
    rate_limit_create: str = "20/minute"
    rate_limit_guest: str = "10/minute"
    rate_limit_auth: str = "10/minute"
    rate_limit_storage_uri: str = "memory://"
    trust_proxy_headers: bool = False

    # Geo
    geo_country_headers: CsvList = ["cf-ipcountry", "x-vercel-ip-country", "x-country-code"]
    geoip_db_path: str | None = None

    # Optional features
    tokens_enabled: bool = True
    guest_links_enabled: bool = True
    guest_link_ttl_days: int = Field(default=7, ge=1, le=90)

    # Google sign-in (optional)
    google_client_id: str | None = None
    google_client_secret: SecretStr | None = None
    # Public sign-up: any verified Google account may sign in. Off by default (fails closed).
    auth_allow_any_email: bool = False
    auth_allowed_emails: CsvList = []
    auth_allowed_domains: CsvList = []
    admin_emails: CsvList = []
    auth_redirect_uris: CsvList = []
    session_token_ttl_days: int = Field(default=30, ge=1, le=365)
    # Local-only identity provider that stands in for Google (refused outside development).
    auth_dev_login: bool = False

    @field_validator(
        "cors_origins",
        "blocked_domains",
        "geo_country_headers",
        "auth_allowed_emails",
        "auth_allowed_domains",
        "admin_emails",
        "auth_redirect_uris",
        mode="before",
    )
    @classmethod
    def _csv(cls, value: object) -> object:
        return _split_csv(value)

    @field_validator("public_base_url")
    @classmethod
    def _strip_slash(cls, value: str) -> str:
        return value.rstrip("/")

    @model_validator(mode="after")
    def _production_guards(self) -> Settings:
        if self.environment == "production" and "*" in self.cors_origins:
            raise ValueError("CORS_ORIGINS='*' is only allowed outside production")
        return self

    @property
    def google_enabled(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)

    @property
    def dev_login_enabled(self) -> bool:
        return self.auth_dev_login and self.environment in ("development", "test")

    @property
    def sign_in_enabled(self) -> bool:
        return self.google_enabled or self.dev_login_enabled


@lru_cache
def get_settings() -> Settings:
    return Settings()  # values (incl. the required API key) come from the environment
