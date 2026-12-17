# Data Model

Defined with SQLModel in `apps/api/app/models.py`; schema changes go through **Alembic** migrations in
`apps/api/migrations/`. The same models must work on **SQLite** (local) and **Postgres** (prod).

## Entity relationship

```
users 1 ───── * links 1 ───── * clicks
users 1 ───── * api_tokens            (owner nullable = created with the admin key)
users 1 ───── * login_requests        (short-lived Google sign-in state)
```

`users` and `login_requests` are only populated when Google sign-in is enabled; the tables always exist so
the schema is the same for every deployment.

## `users`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK | |
| `email` | varchar(320) | **UNIQUE**, NOT NULL | lower-cased |
| `google_sub` | varchar(64) | **UNIQUE**, NOT NULL | stable Google account id — the real identity key |
| `name` | varchar(128) | NULL | |
| `avatar_url` | varchar(512) | NULL | |
| `role` | varchar(8) | NOT NULL, default `member` | `admin` \| `member`; recomputed from `ADMIN_EMAILS` on every login |
| `created_at` | timestamptz | NOT NULL | |
| `last_login_at` | timestamptz | NULL | |
| `disabled_at` | timestamptz | NULL | non-null = cannot sign in; all tokens rejected |

## `links`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | integer | PK, autoincrement | internal only, never exposed |
| `code` | varchar(32) | **UNIQUE**, NOT NULL | generated base62 or custom alias |
| `target_url` | varchar(2048) | NOT NULL | |
| `is_custom` | boolean | NOT NULL, default false | |
| `is_guest` | boolean | NOT NULL, default false | created without sign-in ([ADR-0017](adr/0017-guest-links.md)) |
| `owner_id` | uuid | FK → `users.id` ON DELETE SET NULL, NULL | null = admin-owned |
| `created_at` | timestamptz | NOT NULL, default now (UTC) | |
| `expires_at` | timestamptz | NULL | |
| `click_count` | integer | NOT NULL, default 0 | denormalized for fast lists |

Indexes: `ux_links_code (code)`, `ix_links_owner_created (owner_id, created_at DESC)`.

## `clicks`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | bigint | PK | |
| `link_id` | integer | FK → `links.id` **ON DELETE CASCADE**, NOT NULL | |
| `ts` | timestamptz | NOT NULL | UTC |
| `country` | varchar(7) | NOT NULL, default `unknown` | ISO-3166 alpha-2 |
| `device` | varchar(8) | NOT NULL | `mobile` `tablet` `desktop` `bot` `unknown` |
| `referrer` | varchar(255) | NOT NULL, default `direct` | host only |

Index: `ix_clicks_link_ts (link_id, ts)` — serves every stats query.

**Not stored:** IP address, full user-agent string, full referrer URL, cookies.
See [security-and-privacy.md](security-and-privacy.md).

## `api_tokens`

Holds both optional credential types: personal **API tokens** (`alk_`) and Google **session tokens** (`als_`).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK | |
| `kind` | varchar(8) | NOT NULL | `api` \| `session` |
| `owner_id` | uuid | FK → `users.id` ON DELETE CASCADE, NULL | null = created with the admin key (root) |
| `name` | varchar(64) | NOT NULL | label, or client name for sessions |
| `prefix` | varchar(16) | NOT NULL | first chars, for display |
| `token_hash` | char(64) | **UNIQUE**, NOT NULL | SHA-256 hex of the full token |
| `scopes` | varchar(255) | NOT NULL | space-separated; sessions get all |
| `created_at` | timestamptz | NOT NULL | |
| `expires_at` | timestamptz | NULL | sessions: `SESSION_TOKEN_TTL_DAYS` |
| `last_used_at` | timestamptz | NULL | written at most once per minute |
| `revoked_at` | timestamptz | NULL | non-null = revoked |

Tokens are 32 random base62 chars (~190 bits), so a plain SHA-256 is sufficient (no slow hash needed) and
lookup is a single indexed equality match.

## `login_requests`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | also the `state` sent to Google |
| `client_redirect_uri` | varchar(512) | validated against the allowlist |
| `client_state` | varchar(256) | echoed back to the client |
| `code_challenge` | varchar(128) | PKCE S256 challenge from the client |
| `nonce` | varchar(64) | sent to Google, checked in the id_token |
| `user_id` | uuid NULL | set after Google callback |
| `auth_code_hash` | char(64) NULL, UNIQUE | hash of the one-time code given to the client |
| `created_at` | timestamptz | |
| `expires_at` | timestamptz | created + 10 min (code itself valid 60 s after callback) |
| `used_at` | timestamptz NULL | single use |

Expired rows are purged opportunistically on each new login request.

## Short-code generation

- Alphabet: `0-9A-Za-z` (62 chars). Length: `SHORTCODE_LENGTH` (default 7 → 62⁷ ≈ 3.5 × 10¹²).
- Characters drawn with `secrets.choice` (CSPRNG) — codes are not guessable/sequential.
- **Collision guarantee:** the `UNIQUE` constraint on `links.code` is the source of truth. Insert; on
  `IntegrityError`, roll back and retry with a fresh code (max 5 attempts, then `503`). A pre-insert
  "exists?" check is *not* relied upon because it races.
- Custom aliases share the same column, so an alias can never equal an existing generated code.

## Queries

```sql
-- clicks per day (works on SQLite and Postgres)
SELECT date(ts) AS day, count(*) FROM clicks
WHERE link_id = :id AND ts >= :from GROUP BY day ORDER BY day;

-- top countries / referrers (same shape); devices without LIMIT
SELECT country, count(*) AS n FROM clicks
WHERE link_id = :id AND ts >= :from GROUP BY country ORDER BY n DESC LIMIT 10;

-- on each click (background task)
INSERT INTO clicks (...) VALUES (...);
UPDATE links SET click_count = click_count + 1 WHERE id = :id;   -- atomic, no read-modify-write
```

Zero-filling of missing days happens in Python. Member visibility is enforced by adding
`AND owner_id = :user_id` in the service layer, never in routes.

## SQLite specifics

- `connect_args={"check_same_thread": False}`
- On connect: `PRAGMA foreign_keys=ON` (needed for cascades), `PRAGMA journal_mode=WAL`.
- UUIDs stored as 36-char strings; timestamps always written/read as UTC-aware.

## Migrations

```bash
uv run alembic revision --autogenerate -m "describe change"
uv run alembic upgrade head
```

Every model change ships with a migration; migrations must run on both SQLite and Postgres
(use `batch_alter_table` for SQLite ALTERs); never edit a released migration.
