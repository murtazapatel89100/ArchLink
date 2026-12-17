"""SQLModel tables. See docs/data-model.md."""

import uuid
from datetime import datetime

from sqlalchemy import Column, ForeignKey, Index, String
from sqlmodel import Field, SQLModel

from app.db import UTCDateTime, utcnow


def new_id() -> str:
    return str(uuid.uuid4())


def _dt(nullable: bool = False, index: bool = False) -> Column[datetime]:
    return Column(UTCDateTime(), nullable=nullable, index=index)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: str = Field(default_factory=new_id, primary_key=True, max_length=36)
    email: str = Field(max_length=320, unique=True, index=True)
    google_sub: str = Field(max_length=64, unique=True, index=True)
    name: str | None = Field(default=None, max_length=128)
    avatar_url: str | None = Field(default=None, max_length=512)
    role: str = Field(default="member", max_length=8)
    created_at: datetime = Field(default_factory=utcnow, sa_column=_dt())
    last_login_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))
    disabled_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))


class Link(SQLModel, table=True):
    __tablename__ = "links"
    __table_args__ = (Index("ix_links_owner_created", "owner_id", "created_at"),)

    id: int | None = Field(default=None, primary_key=True)
    code: str = Field(max_length=32, unique=True, index=True)
    target_url: str = Field(max_length=2048)
    is_custom: bool = False
    is_guest: bool = False
    owner_id: str | None = Field(
        default=None,
        sa_column=Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )
    created_at: datetime = Field(default_factory=utcnow, sa_column=_dt(index=True))
    expires_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))
    click_count: int = 0


class Click(SQLModel, table=True):
    __tablename__ = "clicks"
    __table_args__ = (Index("ix_clicks_link_ts", "link_id", "ts"),)

    id: int | None = Field(default=None, primary_key=True)
    link_id: int = Field(
        sa_column=Column(ForeignKey("links.id", ondelete="CASCADE"), nullable=False)
    )
    ts: datetime = Field(default_factory=utcnow, sa_column=_dt())
    country: str = Field(default="unknown", max_length=7)
    device: str = Field(default="unknown", max_length=8)
    referrer: str = Field(default="direct", max_length=255)


class ApiToken(SQLModel, table=True):
    __tablename__ = "api_tokens"

    id: str = Field(default_factory=new_id, primary_key=True, max_length=36)
    kind: str = Field(max_length=8)  # "api" | "session"
    owner_id: str | None = Field(
        default=None,
        sa_column=Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True),
    )
    name: str = Field(max_length=64)
    prefix: str = Field(max_length=16)
    token_hash: str = Field(max_length=64, unique=True, index=True)
    scopes: str = Field(max_length=255)
    created_at: datetime = Field(default_factory=utcnow, sa_column=_dt())
    expires_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))
    last_used_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))
    revoked_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))


class LoginRequest(SQLModel, table=True):
    """Short-lived state for the Google sign-in broker (ADR-0013)."""

    __tablename__ = "login_requests"

    id: str = Field(default_factory=new_id, primary_key=True, max_length=36)
    client_redirect_uri: str = Field(max_length=512)
    client_state: str = Field(max_length=256)
    code_challenge: str = Field(max_length=128)
    nonce: str = Field(max_length=64)
    user_id: str | None = Field(
        default=None,
        sa_column=Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True),
    )
    auth_code_hash: str | None = Field(default=None, max_length=64, unique=True)
    created_at: datetime = Field(default_factory=utcnow, sa_column=_dt())
    expires_at: datetime = Field(sa_column=_dt())
    code_expires_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))
    used_at: datetime | None = Field(default=None, sa_column=_dt(nullable=True))
