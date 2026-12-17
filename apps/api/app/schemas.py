"""Request and response models (docs/api.md)."""

from datetime import date, datetime
from typing import Literal

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, field_validator

Scope = Literal["links:read", "links:write", "stats:read"]
ALL_SCOPES: tuple[Scope, ...] = ("links:read", "links:write", "stats:read")


class ErrorResponse(BaseModel):
    detail: str
    code: str


def _validate_target(value: AnyHttpUrl) -> AnyHttpUrl:
    if value.scheme not in ("http", "https"):
        raise ValueError("URL scheme must be http or https")
    if not value.host or ("." not in value.host and value.host != "localhost"):
        raise ValueError("URL must include a domain")
    if len(str(value)) > 2048:
        raise ValueError("URL must be at most 2048 characters")
    return value


class LinkCreate(BaseModel):
    url: AnyHttpUrl
    alias: str | None = Field(default=None, examples=["promo"])
    expires_at: datetime | None = None

    _check_url = field_validator("url")(_validate_target)


class GuestLinkCreate(BaseModel):
    url: AnyHttpUrl

    _check_url = field_validator("url")(_validate_target)


class OwnerOut(BaseModel):
    id: str
    email: str


class LinkOut(BaseModel):
    code: str
    short_url: str
    target_url: str
    is_custom: bool
    is_guest: bool
    created_at: datetime
    expires_at: datetime | None
    is_expired: bool
    click_count: int
    owner: OwnerOut | None
    sparkline: list[int] | None = Field(
        default=None,
        description="Clicks per day for the last 14 days (only with include_sparkline)",
    )


class GuestLinkOut(BaseModel):
    code: str
    short_url: str
    target_url: str
    created_at: datetime
    expires_at: datetime


class LinkPage(BaseModel):
    items: list[LinkOut]
    total: int
    page: int
    size: int
    pages: int


class StatsRange(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_: datetime = Field(alias="from", serialization_alias="from")
    to: datetime
    days: int


class DayClicks(BaseModel):
    date: date
    clicks: int


class CountryClicks(BaseModel):
    country: str
    clicks: int
    percentage: float


class DeviceClicks(BaseModel):
    device: str
    clicks: int
    percentage: float


class ReferrerClicks(BaseModel):
    referrer: str
    clicks: int
    percentage: float


class LinkStats(BaseModel):
    code: str
    total_clicks: int
    clicks_in_range: int
    range: StatsRange
    clicks_per_day: list[DayClicks]
    top_countries: list[CountryClicks]
    devices: list[DeviceClicks]
    top_referrers: list[ReferrerClicks]


class TokenCreate(BaseModel):
    name: str = Field(min_length=1, max_length=64)
    scopes: list[Scope] = Field(default_factory=lambda: list(ALL_SCOPES), min_length=1)
    expires_at: datetime | None = None


class TokenOut(BaseModel):
    id: str
    name: str
    prefix: str
    scopes: list[str]
    owner: OwnerOut | None
    created_at: datetime
    expires_at: datetime | None
    last_used_at: datetime | None
    revoked: bool


class TokenCreated(TokenOut):
    token: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str | None
    avatar_url: str | None
    role: str
    created_at: datetime
    last_login_at: datetime | None
    disabled: bool
    links_count: int | None = None


class Features(BaseModel):
    tokens: bool
    google: bool
    guest_links: bool
    dev_login: bool
    public_base_url: str = Field(description="Base URL that short links are served from")


class AuthInfo(BaseModel):
    kind: Literal["admin_key", "token", "session"]
    user: UserOut | None
    scopes: list[str]
    is_admin: bool
    expires_at: datetime | None
    features: Features


class AuthTokenRequest(BaseModel):
    code: str = Field(min_length=10, max_length=128)
    code_verifier: str = Field(min_length=43, max_length=128)
    client_name: str = Field(default="ArchLink client", max_length=64)


class AuthTokenResponse(BaseModel):
    token: str
    expires_at: datetime
    user: UserOut


class Health(BaseModel):
    status: Literal["ok", "degraded"]
    version: str
    database: Literal["ok", "error"]


class TopLink(BaseModel):
    code: str
    short_url: str
    target_url: str
    clicks: int


class StatsOverview(BaseModel):
    """Totals across every link the caller can see."""

    links: int
    total_clicks: int
    clicks_in_range: int
    range: StatsRange
    clicks_per_day: list[DayClicks]
    top_links: list[TopLink]
