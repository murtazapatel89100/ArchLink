import { invoke, isTauri } from "@tauri-apps/api/core";
import type {
  ApiTokenItem,
  CountryStat,
  DailyPoint,
  DeviceStat,
  LinkStatus,
  ReferrerStat,
  ServerProfile,
  ShortLinkItem,
  UserItem,
} from "./mock-data";

// Typed wrappers around the Tauri commands in src-tauri/src/commands.rs. All HTTP happens in Rust
// (archlink-core); the webview never sees a credential. Outside Tauri (browser dev, Storybook,
// Vitest, Playwright) `live()` is false and the store keeps using the mock data instead.

export const live = () => isTauri();

// --- API shapes (mirror crates/archlink-core/src/types.rs) -------------------------------------

export interface ApiLink {
  code: string;
  short_url: string;
  target_url: string;
  is_custom: boolean;
  is_guest: boolean;
  created_at: string;
  expires_at: string | null;
  is_expired: boolean;
  click_count: number;
  owner: { id: string; email: string } | null;
  sparkline?: number[] | null;
}

export interface ApiLinkPage {
  items: ApiLink[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

interface Breakdown {
  clicks: number;
  percentage: number;
}

export interface ApiStats {
  code: string;
  total_clicks: number;
  clicks_in_range: number;
  range: { from: string; to: string; days: number };
  clicks_per_day: { date: string; clicks: number }[];
  top_countries: (Breakdown & { country: string })[];
  devices: (Breakdown & { device: string })[];
  top_referrers: (Breakdown & { referrer: string })[];
}

export interface ApiOverview {
  links: number;
  total_clicks: number;
  clicks_in_range: number;
  range: { from: string; to: string; days: number };
  clicks_per_day: { date: string; clicks: number }[];
  top_links: { code: string; short_url: string; target_url: string; clicks: number }[];
}

export interface ApiToken {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked: boolean;
}

export interface ApiUser {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
  last_login_at: string | null;
  disabled: boolean;
  links_count: number | null;
}

export interface Features {
  tokens: boolean;
  google: boolean;
  guest_links: boolean;
  dev_login: boolean;
}

export interface AuthInfo {
  kind: "admin_key" | "token" | "session";
  user: ApiUser | null;
  scopes: string[];
  is_admin: boolean;
  expires_at: string | null;
  features: Features;
}

export interface Health {
  status: string;
  version: string;
  database: string;
}

export interface Profile {
  id: string;
  name: string;
  base_url: string;
}

export interface Profiles {
  profiles: Profile[];
  active: string | null;
}

/** Error thrown by every command: the API's `{code, detail}` plus the HTTP status. */
export class ApiError extends Error {
  constructor(
    readonly status: number | null,
    readonly code: string,
    readonly detail: string,
  ) {
    super(detail);
  }
}

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && "detail" in err) {
      const e = err as { status: number | null; code: string; detail: string };
      throw new ApiError(e.status, e.code, e.detail);
    }
    throw new ApiError(null, "error", String(err));
  }
}

export const api = {
  listProfiles: () => call<Profiles>("list_profiles"),
  saveProfile: (profile: Profile) => call<Profiles>("save_profile", { profile }),
  deleteProfile: (id: string) => call<Profiles>("delete_profile", { id }),
  setActiveProfile: (id: string) => call<Profiles>("set_active_profile", { id }),
  features: () => call<Features>("auth_features"),
  health: (profileId?: string) => call<Health>("health", { profileId }),
  loginToken: (profileId: string, token: string) =>
    call<AuthInfo>("login_token", { profileId, token }),
  loginGoogle: (profileId: string) => call<AuthInfo>("login_google", { profileId }),
  logout: () => call<void>("logout"),
  whoami: () => call<AuthInfo>("whoami"),
  deleteAccount: () => call<void>("delete_account"),
  listLinks: () => call<ApiLinkPage>("list_links", { args: { size: 100 } }),
  getLink: (code: string) => call<ApiLink>("get_link", { code }),
  createLink: (args: { url: string; alias?: string; expires_at?: string }) =>
    call<ApiLink>("create_link", { args }),
  deleteLink: (code: string) => call<void>("delete_link", { code }),
  getStats: (code: string, days: number) => call<ApiStats>("get_stats", { code, days }),
  getOverview: (days: number) => call<ApiOverview>("get_overview", { days }),
  listTokens: () => call<ApiToken[]>("list_tokens"),
  createToken: (args: { name: string; scopes: string[]; expires_at?: string }) =>
    call<ApiToken & { token: string }>("create_token", { args }),
  revokeToken: (id: string) => call<void>("revoke_token", { id }),
  listUsers: () => call<ApiUser[]>("list_users"),
  setUserDisabled: (id: string, disabled: boolean) =>
    call<void>("set_user_disabled", { id, disabled }),
};

// --- adapters: API → UI types ------------------------------------------------------------------

const DAY_MS = 86_400_000;

export function relativeTime(iso: string, now = Date.now()): string {
  const diff = now - new Date(iso).getTime();
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.round(months / 12)}y ago`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${formatDate(iso)}, ${d.toISOString().slice(11, 16)} UTC`;
}

function dayLabel(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

export function linkStatus(link: ApiLink, now = Date.now()): LinkStatus {
  if (link.is_expired) return "expired";
  if (link.expires_at && new Date(link.expires_at).getTime() - now < 7 * DAY_MS) return "expiring";
  return "active";
}

function expiresLabel(link: ApiLink, now = Date.now()): string {
  if (!link.expires_at) return "Never";
  const ms = new Date(link.expires_at).getTime() - now;
  if (ms <= 0) return "Expired";
  const days = Math.ceil(ms / DAY_MS);
  return days <= 30 ? `Expires in ${days}d` : `Expires ${formatDate(link.expires_at)}`;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function toLinkItem(link: ApiLink): ShortLinkItem {
  return {
    id: link.code,
    code: link.code,
    shortUrl: link.short_url,
    targetUrl: link.target_url,
    domain: hostOf(link.target_url),
    clicks: link.click_count,
    rangeDeltaPct: 0,
    sparkline: link.sparkline ?? Array.from({ length: 14 }, () => 0),
    createdRelative: relativeTime(link.created_at),
    createdAt: formatDateTime(link.created_at),
    expiresLabel: expiresLabel(link),
    expiredDateText: link.is_expired && link.expires_at ? formatDate(link.expires_at) : undefined,
    status: linkStatus(link),
    isCustomAlias: link.is_custom,
    createdBy: link.owner?.email ?? "admin",
    dailySeries: [],
    countries: [],
    devices: [],
    referrers: [],
  };
}

let regionNames: Intl.DisplayNames | undefined;
function countryName(code: string): string {
  if (code === "unknown") return "Unknown";
  try {
    regionNames ??= new Intl.DisplayNames(undefined, { type: "region" });
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

const DEVICE_COLORS: Record<string, string> = {
  Mobile: "#22D3EE",
  Desktop: "#8B5CF6",
  Tablet: "#F59E0B",
  Bot: "#6B7280",
  Unknown: "#374151",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Merge a stats response into a link item (detail screen). */
export function withStats(item: ShortLinkItem, stats: ApiStats): ShortLinkItem {
  const series: DailyPoint[] = stats.clicks_per_day.map((d) => ({
    date: dayLabel(d.date),
    clicks: d.clicks,
  }));
  const countries: CountryStat[] = stats.top_countries.map((c) => ({
    code: c.country === "unknown" ? "XX" : c.country.toUpperCase(),
    name: countryName(c.country),
    clicks: c.clicks,
    percentage: c.percentage,
  }));
  const devices: DeviceStat[] = stats.devices.map((d) => {
    const type = capitalize(d.device) as DeviceStat["type"];
    return {
      type,
      clicks: d.clicks,
      percentage: d.percentage,
      color: DEVICE_COLORS[type] ?? "#374151",
    };
  });
  const referrers: ReferrerStat[] = stats.top_referrers.map((r) => ({
    source: r.referrer,
    clicks: r.clicks,
    percentage: r.percentage,
  }));
  return {
    ...item,
    clicks: stats.total_clicks,
    dailySeries: series,
    countries,
    devices,
    referrers,
    statsDays: stats.range.days,
  };
}

export function overviewSeries(overview: ApiOverview): DailyPoint[] {
  return overview.clicks_per_day.map((d) => ({ date: dayLabel(d.date), clicks: d.clicks }));
}

export function toTokenItem(token: ApiToken): ApiTokenItem {
  return {
    id: token.id,
    name: token.name,
    prefix: `${token.prefix}…`,
    scopes: token.scopes as ApiTokenItem["scopes"],
    created: formatDate(token.created_at),
    expires: token.expires_at ? formatDate(token.expires_at) : "Never",
    lastUsed: token.last_used_at ? relativeTime(token.last_used_at) : "Never",
  };
}

function initials(name: string | null, email: string): string {
  const source = (name ?? email.split("@")[0]).trim();
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function toUserItem(user: ApiUser): UserItem {
  return {
    id: user.id,
    name: user.name ?? user.email,
    initials: initials(user.name, user.email),
    email: user.email,
    role: user.role === "admin" ? "Admin" : "Member",
    lastLogin: user.last_login_at ? relativeTime(user.last_login_at) : "Never",
    linksCount: user.links_count ?? 0,
    active: !user.disabled,
  };
}

export function toServerProfile(
  profile: Profile,
  activeId: string | null,
  extras: Partial<
    Pick<ServerProfile, "googleEnabled" | "healthy" | "latencyMs" | "authMethod">
  > = {},
): ServerProfile {
  let host = profile.base_url;
  try {
    host = new URL(profile.base_url).host;
  } catch {
    // keep the raw URL
  }
  return {
    id: profile.id,
    name: profile.name,
    host,
    url: profile.base_url,
    isDefault: profile.id === activeId,
    googleEnabled: extras.googleEnabled ?? false,
    authMethod: extras.authMethod ?? "API token",
    healthy: extras.healthy ?? true,
    latencyMs: extras.latencyMs,
  };
}

/** Message for a toast from any thrown error. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.detail;
  return err instanceof Error ? err.message : String(err);
}
