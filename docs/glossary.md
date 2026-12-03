# Glossary

| Term | Meaning |
|---|---|
| **Link** | A mapping from a code to a target URL, with optional expiry and an optional owner |
| **Code** | The path segment of a short URL (`aB3xY9k` in `https://go.example.com/aB3xY9k`). Either generated or a custom alias |
| **Alias** | A code chosen by the user instead of generated |
| **Target URL** | The long URL a link redirects to |
| **Short URL** | `PUBLIC_BASE_URL/code` |
| **Click** | One logged `GET /{code}` that resulted in a redirect |
| **Expired link** | A link whose `expires_at` is in the past; returns 410, is not deleted |
| **Admin key** | The root credential from `ARCHLINK_API_KEY` |
| **API token** | Optional scoped credential, prefix `alk_` |
| **Session token** | Credential issued after Google sign-in, prefix `als_` |
| **Credential** | Any of: admin key, API token, session token |
| **Principal** | The resolved identity behind a request: kind, user (optional), scopes, admin flag |
| **Scope** | A permission on an API token: `links:read`, `links:write`, `stats:read` |
| **User** | A Google account allowed to sign in; role `admin` or `member` |
| **Owner** | The user a link or token belongs to; none = root/admin-owned |
| **Profile** | (CLI / desktop) a named server URL with its stored credential |
| **PKCE** | Proof Key for Code Exchange (RFC 7636) — protects the one-time login code |
| **Loopback redirect** | OAuth redirect to `http://127.0.0.1:<port>` where the CLI/desktop listens briefly |
| **oob** | "Out of band" — headless login where the user copies a code from the browser into the terminal |
