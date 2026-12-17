"use server";

// Server actions used by the dashboard and the guest form. Each returns a Result so expected API
// errors (409 alias taken, 422 validation, 429 rate limited…) can be shown in the UI.

import { redirect } from "next/navigation";
import {
  linkToItem,
  overviewToView,
  profileFrom,
  statsToView,
  tokenToItem,
} from "./adapters";
import { apiUrl, publicApi, sessionApi, unwrap } from "./api";
import { getSession } from "./session";
import type {
  ApiTokenItem,
  GuestLinkView,
  LinkStatsView,
  OverviewView,
  ProfileView,
  Result,
  ShortLinkItem,
} from "./view";

const PAGE_SIZE = 100;
const MAX_PAGES = 10;

function map<T, U>(result: Result<T>, fn: (data: T) => U): Result<U> {
  return result.ok ? { ok: true, data: fn(result.data) } : result;
}

export async function getProfile(): Promise<Result<ProfileView>> {
  const api = await sessionApi();
  return map(await unwrap(api.GET("/api/v1/auth/me")), profileFrom);
}

/** All of the user's links (up to 1,000), newest first, with 14-day sparklines. */
export async function listLinks(): Promise<Result<ShortLinkItem[]>> {
  const api = await sessionApi();
  const items: ShortLinkItem[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await unwrap(
      api.GET("/api/v1/links", {
        params: { query: { page, size: PAGE_SIZE, include_sparkline: true } },
      }),
    );
    if (!result.ok) return result;
    const now = Date.now();
    items.push(...result.data.items.map((l) => linkToItem(l, now)));
    if (page >= result.data.pages) break;
  }
  return { ok: true, data: items };
}

export interface LinkDetail {
  link: ShortLinkItem;
  stats: LinkStatsView;
}

export async function getLinkDetail(
  code: string,
  days: number,
): Promise<Result<LinkDetail>> {
  const api = await sessionApi();
  const path = { params: { path: { code } } };
  const [link, stats, previous] = await Promise.all([
    unwrap(api.GET("/api/v1/links/{code}", path)),
    unwrap(
      api.GET("/api/v1/links/{code}/stats", {
        params: { path: { code }, query: { days } },
      }),
    ),
    days * 2 <= 365
      ? unwrap(
          api.GET("/api/v1/links/{code}/stats", {
            params: { path: { code }, query: { days: days * 2 } },
          }),
        )
      : Promise.resolve(null),
  ]);
  if (!link.ok) return link;
  if (!stats.ok) return stats;
  return {
    ok: true,
    data: {
      link: linkToItem(link.data),
      stats: statsToView(stats.data, previous?.ok ? previous.data : undefined),
    },
  };
}

export interface CreateLinkInput {
  url: string;
  alias?: string;
  expiresAt?: string;
}

export async function createLink(
  input: CreateLinkInput,
): Promise<Result<ShortLinkItem>> {
  const api = await sessionApi();
  const result = await unwrap(
    api.POST("/api/v1/links", {
      body: {
        url: input.url,
        alias: input.alias || null,
        expires_at: input.expiresAt || null,
      },
    }),
  );
  return map(result, (l) => linkToItem(l));
}

export async function deleteLink(code: string): Promise<Result<null>> {
  const api = await sessionApi();
  const result = await unwrap(
    api.DELETE("/api/v1/links/{code}", { params: { path: { code } } }),
  );
  return map(result, () => null);
}

export async function getOverview(days: number): Promise<Result<OverviewView>> {
  const api = await sessionApi();
  return map(
    await unwrap(
      api.GET("/api/v1/stats/overview", { params: { query: { days } } }),
    ),
    overviewToView,
  );
}

export async function listTokens(): Promise<Result<ApiTokenItem[]>> {
  const api = await sessionApi();
  return map(await unwrap(api.GET("/api/v1/tokens")), (tokens) =>
    tokens.filter((t) => !t.revoked).map(tokenToItem),
  );
}

export interface CreateTokenInput {
  name: string;
  scopes: ApiTokenItem["scopes"];
  expiresAt?: string;
}

/** The secret is returned once to show it; it's never stored by the web app. */
export async function createToken(
  input: CreateTokenInput,
): Promise<Result<{ token: ApiTokenItem; secret: string }>> {
  const api = await sessionApi();
  const result = await unwrap(
    api.POST("/api/v1/tokens", {
      body: {
        name: input.name,
        scopes: input.scopes,
        expires_at: input.expiresAt || null,
      },
    }),
  );
  return map(result, (created) => ({
    token: tokenToItem(created),
    secret: created.token,
  }));
}

export async function revokeToken(id: string): Promise<Result<null>> {
  const api = await sessionApi();
  return map(
    await unwrap(
      api.DELETE("/api/v1/tokens/{token_id}", {
        params: { path: { token_id: id } },
      }),
    ),
    () => null,
  );
}

/** Delete the account, its links and tokens, then sign out. */
export async function deleteAccount(): Promise<Result<null>> {
  const api = await sessionApi();
  const result = await unwrap(api.DELETE("/api/v1/auth/account"));
  if (!result.ok) return result;
  (await getSession()).destroy();
  redirect("/?account=deleted");
}

/** Guest link: no sign-in, 7-day expiry, no stats. */
export async function createGuestLink(
  url: string,
): Promise<Result<GuestLinkView>> {
  const result = await unwrap(
    publicApi().POST("/api/v1/links/guest", { body: { url } }),
  );
  return map(result, (g) => ({
    code: g.code,
    shortUrl: g.short_url,
    targetUrl: g.target_url,
    createdAt: g.created_at,
    expiresAt: g.expires_at,
  }));
}

/** Host short links are served from (the API's own host), for the alias prefix in forms. */
/** Host short links are served from, as the API reports it (ARCHLINK_API_URL may be a private address). */
export async function getShortHost(): Promise<Result<string>> {
  const features = await unwrap(publicApi().GET("/api/v1/auth/features"));
  if (features.ok && features.data.public_base_url) {
    return { ok: true, data: new URL(features.data.public_base_url).host };
  }
  return { ok: true, data: new URL(apiUrl()).host };
}
