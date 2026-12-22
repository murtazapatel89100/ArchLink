// View models used by the UI components. Built from API responses in ./adapters.ts.

export type LinkStatus = "active" | "expiring" | "expired";

export interface DailyPoint {
  date: string;
  clicks: number;
}

export interface CountryStat {
  /** ISO-3166 alpha-2, or "XX" for unknown. */
  code: string;
  name: string;
  clicks: number;
  percentage: number;
}

export interface DeviceStat {
  type: "Mobile" | "Desktop" | "Tablet" | "Bot" | "Unknown";
  clicks: number;
  percentage: number;
  color: string;
}

export interface ReferrerStat {
  source: string;
  clicks: number;
  percentage: number;
}

export interface ShortLinkItem {
  /** The short code is the link's identity in the UI. */
  id: string;
  code: string;
  /** Full short URL from the API, e.g. https://archlink.murtazapatel.dev/promo */
  shortUrl: string;
  /** Short URL without the scheme, for display. */
  shortDisplay: string;
  targetUrl: string;
  domain: string;
  clicks: number;
  sparkline: number[];
  createdRelative: string;
  createdAt: string;
  expiresLabel: string;
  expiredDateText?: string;
  status: LinkStatus;
  isCustomAlias: boolean;
  createdBy: string;
}

export interface LinkStatsView {
  days: number;
  totalClicks: number;
  clicksInRange: number;
  /** % change vs. the previous period of the same length, when known. */
  rangeDeltaPct: number | null;
  dailySeries: DailyPoint[];
  countries: CountryStat[];
  devices: DeviceStat[];
  referrers: ReferrerStat[];
}

export interface ApiTokenItem {
  id: string;
  name: string;
  prefix: string;
  scopes: Array<"links:read" | "links:write" | "stats:read">;
  created: string;
  expires: string;
  lastUsed: string;
}

export interface ProfileView {
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export interface TopLinkView {
  code: string;
  shortDisplay: string;
  targetUrl: string;
  clicks: number;
}

export interface OverviewView {
  days: number;
  links: number;
  totalClicks: number;
  clicksInRange: number;
  dailySeries: DailyPoint[];
  topLinks: TopLinkView[];
}

export interface GuestLinkView {
  code: string;
  shortUrl: string;
  targetUrl: string;
  createdAt: string;
  expiresAt: string;
}

export interface ActionError {
  status: number;
  code: string;
  detail: string;
}

export type Result<T> =
  { ok: true; data: T } | { ok: false; error: ActionError };

/** Words the API refuses as aliases (keep in sync with apps/api/app/services/shortcode.py). */
export const RESERVED_WORDS = new Set([
  "api",
  "docs",
  "redoc",
  "openapi.json",
  "health",
  "favicon.ico",
  "robots.txt",
  "static",
  "assets",
  "admin",
  "login",
  "logout",
  "auth",
  "guest",
  "dashboard",
]);
