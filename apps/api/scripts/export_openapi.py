"""Write the API's OpenAPI schema to packages/api-client/openapi.json (no server, no env needed)."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import Settings
from app.main import create_app

OUT = Path(__file__).resolve().parents[3] / "packages" / "api-client" / "openapi.json"


def main() -> None:
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        archlink_api_key="x" * 32,
        database_url="sqlite://",
        environment="test",
    )
    schema = create_app(settings).openapi()
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    target.write_text(json.dumps(schema, indent=2, sort_keys=True) + "\n")
    print(f"wrote {target}")


if __name__ == "__main__":
    main()
