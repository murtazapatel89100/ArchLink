# 0013 — Google sign-in brokered by the API with PKCE

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Users should be able to log in with Google from the web dashboard, the desktop app and the CLI. Each
client registering its own Google OAuth client (web, desktop, TV/device) would make self-hosting painful.

## Decision
The **API** is the only OAuth client registered with Google (one client id/secret, one redirect URI:
`PUBLIC_BASE_URL/api/v1/auth/google/callback`). Clients authenticate to the API with an
authorization-code + PKCE (S256) exchange:

1. Client → `GET /api/v1/auth/google/start?redirect_uri&code_challenge&state`.
2. API stores a login request, redirects to Google with its own state + nonce.
3. Google → API callback: exchange code, verify id_token (iss, aud, exp, nonce, `email_verified`),
   check allowlist, upsert user by `google_sub`.
4. API → client `redirect_uri?code=<one-time, 60 s>&state`.
5. Client → `POST /api/v1/auth/token {code, code_verifier}` → `als_` session token.

Allowed client redirects: loopback (`127.0.0.1` / `localhost`, any port), `oob` (code shown on a page for
headless CLI), and `AUTH_REDIRECT_URIS` (the web dashboard).

## Alternatives considered
- Clients verify Google ID tokens themselves and send them to the API — each client needs its own Google
  client id and the API must accept many audiences.
- Auth.js in the web app — web-only.
- Google device-authorization flow for CLI — needs a separate "TVs and Limited Input" client type.

## Consequences
- Self-hosters configure Google once. Clients never hold Google secrets or tokens.
- The API must defend the flow: strict redirect allowlist, single-use short-lived codes, PKCE required,
  rate limits on `/api/v1/auth/*`.
