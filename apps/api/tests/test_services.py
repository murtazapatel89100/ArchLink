import pytest

from app.services.clicks import referrer_host, snapshot
from app.services.geo import country_for
from app.services.shortcode import ALPHABET, alias_problem, generate
from app.services.useragent import device_for


def test_generate_uses_base62() -> None:
    code = generate(12)
    assert len(code) == 12
    assert set(code) <= set(ALPHABET)


@pytest.mark.parametrize(
    ("alias", "ok"),
    [
        ("promo", True),
        ("a_b-c", True),
        ("ab", False),
        ("x" * 33, False),
        ("API", False),
        ("he llo", False),
    ],
)
def test_alias_rules(alias: str, ok: bool) -> None:
    assert (alias_problem(alias) is None) is ok


@pytest.mark.parametrize(
    ("ua", "device"),
    [
        (None, "unknown"),
        ("Mozilla/5.0 (compatible; Googlebot/2.1)", "bot"),
        ("curl/8.0", "bot"),
        ("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15", "tablet"),
        (
            "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/120 Safari/537.36",
            "tablet",
        ),
        (
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile",
            "mobile",
        ),
        (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
            "desktop",
        ),
        (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15",
            "desktop",
        ),
        ("SomethingElse/1.0", "unknown"),
    ],
)
def test_device_classification(ua: str | None, device: str) -> None:
    assert device_for(ua) == device


def test_country_lookup() -> None:
    headers = ["cf-ipcountry", "x-vercel-ip-country"]
    assert country_for({"x-vercel-ip-country": "de"}, headers, None, None) == "DE"
    assert country_for({"cf-ipcountry": "XX"}, headers, None, None) == "unknown"
    assert country_for({}, headers, "1.2.3.4", "/nonexistent.mmdb") == "unknown"


def test_referrer_and_snapshot() -> None:
    assert referrer_host(None, "go.test") == "direct"
    assert referrer_host("https://www.GitHub.com/x?y", "go.test") == "github.com"
    assert referrer_host("https://go.test/other", "go.test") == "direct"
    assert snapshot(
        {"User-Agent": "x", "Cookie": "secret", "CF-IPCountry": "IN"}, ["cf-ipcountry"]
    ) == {
        "user-agent": "x",
        "cf-ipcountry": "IN",
    }
