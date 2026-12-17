"""Classify a User-Agent as mobile / tablet / desktop / bot / unknown."""

from functools import lru_cache

from ua_parser import parse

_BOT_HINTS = ("bot", "crawler", "spider", "slurp", "preview", "fetch", "curl", "wget", "python")
_DESKTOP_OS = ("Windows", "Mac OS X", "macOS", "Linux", "Ubuntu", "Fedora", "Chrome OS", "FreeBSD")


@lru_cache(maxsize=2048)
def device_for(user_agent: str | None) -> str:
    if not user_agent:
        return "unknown"
    lowered = user_agent.lower()
    if any(hint in lowered for hint in _BOT_HINTS):
        return "bot"

    result = parse(user_agent)
    device = (result.device.family if result.device else "") or ""
    os_family = (result.os.family if result.os else "") or ""

    if device == "Spider":
        return "bot"
    if "ipad" in lowered or "tablet" in lowered or device.lower().startswith(("ipad", "tablet")):
        return "tablet"
    if os_family == "Android" and "mobile" not in lowered:
        return "tablet"
    if os_family in ("iOS", "Android") or "mobile" in lowered:
        return "mobile"
    if os_family.startswith(_DESKTOP_OS):
        return "desktop"
    return "unknown"
