# 0003 — Random base62 codes guarded by a unique constraint

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Codes must be short, URL-safe, never collide, and ideally not reveal how many links exist.

## Decision
Draw `SHORTCODE_LENGTH` (default 7) characters from `[0-9A-Za-z]` with `secrets.choice`. Insert; the
`UNIQUE` index on `links.code` is the authority. On `IntegrityError`, retry with a new code (≤ 5 tries,
then `503 code_space_exhausted`).

## Alternatives considered
- **Base62 of the auto-increment id** — trivially collision-free but sequential: leaks volume and lets
  people enumerate every link. Would also need a separate path for custom aliases.
- **Hash of the URL** — same URL → same code breaks per-link stats/expiry; truncation still collides.
- **Pre-check then insert** — races under concurrency.

## Consequences
62⁷ ≈ 3.5 × 10¹² codes; at a million links the chance a single attempt collides is ~3 × 10⁻⁷.
Deleted codes may in theory be reissued; acceptable at this space size.
