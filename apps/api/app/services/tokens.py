"""API and session tokens: random secrets stored only as SHA-256 hashes (ADR-0012)."""

import hashlib
import secrets

from app.services.shortcode import ALPHABET

API_PREFIX = "alk_"
SESSION_PREFIX = "als_"
SECRET_LENGTH = 32
DISPLAY_PREFIX_LENGTH = 10  # "alk_" + 6 characters


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def mint(kind: str) -> tuple[str, str, str]:
    """Return (secret, display prefix, hash) for a new token of `kind` ("api" | "session")."""
    prefix = API_PREFIX if kind == "api" else SESSION_PREFIX
    secret = prefix + "".join(secrets.choice(ALPHABET) for _ in range(SECRET_LENGTH))
    return secret, secret[:DISPLAY_PREFIX_LENGTH], hash_token(secret)


def looks_like_token(value: str) -> bool:
    return value.startswith((API_PREFIX, SESSION_PREFIX)) and len(value) > len(API_PREFIX)
