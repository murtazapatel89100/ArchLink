"""Identity providers for the sign-in broker (ADR-0013): Google, and a local dev stand-in."""

import base64
import hashlib
import secrets
from dataclasses import dataclass
from typing import Any, Protocol
from urllib.parse import urlencode

import httpx
import jwt

from app.config import Settings
from app.errors import AppError

GOOGLE_AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN = "https://oauth2.googleapis.com/token"  # noqa: S105 - endpoint URL, not a secret
GOOGLE_JWKS = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = ("https://accounts.google.com", "accounts.google.com")


@dataclass(frozen=True)
class Identity:
    subject: str  # stable provider id, stored as users.google_sub
    email: str
    email_verified: bool
    name: str | None = None
    picture: str | None = None


class SigningKeys(Protocol):
    def get_signing_key_from_jwt(self, token: str) -> Any: ...


class GoogleProvider:
    name = "google"

    def __init__(self, settings: Settings, http: httpx.Client, keys: SigningKeys) -> None:
        assert settings.google_client_id
        assert settings.google_client_secret
        self.client_id = settings.google_client_id
        self.client_secret = settings.google_client_secret.get_secret_value()
        self.http = http
        self.keys = keys

    def authorize_url(self, state: str, nonce: str, callback_url: str) -> str:
        query = {
            "client_id": self.client_id,
            "redirect_uri": callback_url,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "nonce": nonce,
            "prompt": "select_account",
        }
        return f"{GOOGLE_AUTHORIZE}?{urlencode(query)}"

    def identity(self, code: str, nonce: str, callback_url: str) -> Identity:
        try:
            response = self.http.post(
                GOOGLE_TOKEN,
                data={
                    "code": code,
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "redirect_uri": callback_url,
                    "grant_type": "authorization_code",
                },
            )
            response.raise_for_status()
            id_token = response.json()["id_token"]
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            raise AppError(502, "google_unavailable", "Google sign-in failed, try again") from exc

        try:
            key = self.keys.get_signing_key_from_jwt(id_token).key
            claims = jwt.decode(
                id_token,
                key,
                algorithms=["RS256"],
                audience=self.client_id,
                issuer=GOOGLE_ISSUERS,
                options={"require": ["exp", "iat", "sub", "email"]},
            )
        except jwt.PyJWTError as exc:
            raise AppError(400, "invalid_grant", "Google returned an invalid ID token") from exc
        if claims.get("nonce") != nonce:
            raise AppError(400, "invalid_grant", "Sign-in response did not match this request")
        return Identity(
            subject=str(claims["sub"]),
            email=str(claims["email"]).lower(),
            email_verified=bool(claims.get("email_verified")),
            name=claims.get("name"),
            picture=claims.get("picture"),
        )


def pkce_challenge(verifier: str) -> str:
    """RFC 7636 S256: base64url(sha256(verifier)) without padding."""
    digest = hashlib.sha256(verifier.encode()).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def random_secret(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)
