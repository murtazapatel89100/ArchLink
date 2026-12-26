"""Base62 short codes and custom-alias rules (ADR-0003)."""

import re
import secrets

ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
ALIAS_RE = re.compile(r"^[A-Za-z0-9_-]{3,32}$")

# Paths the API, or the web app when it shares the host (apps/web/src/proxy.ts), needs at the root.
RESERVED = frozenset(
    {
        "api",
        "docs",
        "redoc",
        "openapi.json",
        "health",
        "favicon.ico",
        "robots.txt",
        "static",
        "assets",
        "admin",
        "login",
        "logout",
        "auth",
        "guest",
        "dashboard",
        "_next",
        "privacy",
        "terms",
    }
)


def generate(length: int) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(length))


def alias_problem(alias: str) -> str | None:
    """Return a human-readable reason the alias is invalid, or None if it's fine."""
    if not ALIAS_RE.fullmatch(alias):
        return "Alias must be 3-32 characters: letters, digits, '-' or '_'"
    if alias.lower() in RESERVED:
        return f"'{alias}' is a reserved word"
    return None
