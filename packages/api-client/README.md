# @archlink/api-client

TypeScript types and a thin `openapi-fetch` client, **generated** from the API's OpenAPI schema.

```bash
# from apps/api — export the schema
uv run python scripts/export_openapi.py
# from packages/api-client — regenerate the types
pnpm gen
```

Commit both `openapi.json` and `src/schema.d.ts`. CI fails if either is stale. Don't edit generated
files by hand. See [ADR-0005](../../docs/adr/0005-api-contract-openapi.md).

```ts
import { createArchLinkClient } from "@archlink/api-client";

const api = createArchLinkClient({ baseUrl: "https://archlink.murtazapatel.dev", credential: token });
const { data, error } = await api.GET("/api/v1/links", { params: { query: { size: 20 } } });
```
