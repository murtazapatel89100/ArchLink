// Map API responses (@archlink/api-client) to the UI's view models (./view.ts).

import type {
  LinkOut,
  LinkStats,
  Schemas,
  StatsOverview,
  TokenOut,
} from "@archlink/api-client";
import type {
  ApiTokenItem,
  CountryStat,
  DailyPoint,
  DeviceStat,
  LinkStatsView,
  OverviewView,
  ProfileView,
  ShortLinkItem,
} from "./view";

const DAY_MS = 86_400_000;
const EXPIRING_SOON_DAYS = 3;

export function stripScheme(url: string) {
  return url.replace(/^https?:\/\//, "");
}

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function relativeTime(iso: string, now = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const timeFmt = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});
const dayLabelFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

export function formatDate(iso: string) {
  return dateFmt.format(new Date(iso));
}

export function formatDateTime(iso: string) {
  const d = new Date(iso);
  return `${dateFmt.format(d)}, ${timeFmt.format(d)} UTC`;
}

export function dayLabel(isoDate: string) {
  return dayLabelFmt.format(new Date(`${isoDate}T00:00:00Z`));
}

export function linkToItem(link: LinkOut, now = Date.now()): ShortLinkItem {
  const expiresMs = link.expires_at
    ? new Date(link.expires_at).getTime()
    : null;
  const daysLeft =
    expiresMs === null ? null : Math.ceil((expiresMs - now) / DAY_MS);
  const status =
    link.is_expired || (daysLeft !== null && daysLeft <= 0)
      ? "expired"
      : daysLeft !== null && daysLeft <= EXPIRING_SOON_DAYS
        ? "expiring"
        : "active";
  const expiresLabel =
    expiresMs === null
      ? "Never"
      : status === "expired"
        ? "Expired"
        : `Expires in ${daysLeft}d`;
  return {
    id: link.code,
    code: link.code,
    shortUrl: link.short_url,
    shortDisplay: stripScheme(link.short_url),
    targetUrl: link.target_url,
    domain: hostOf(link.target_url),
    clicks: link.click_count,
    sparkline: link.sparkline ?? [],
    createdRelative: relativeTime(link.created_at, now),
    createdAt: formatDateTime(link.created_at),
    expiresLabel,
    expiredDateText: link.expires_at ? formatDate(link.expires_at) : undefined,
    status,
    isCustomAlias: link.is_custom,
    createdBy: link.owner?.email ?? (link.is_guest ? "Guest" : "Admin key"),
  };
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export function countryName(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "Unknown";
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

const DEVICE_STYLE: Record<
  string,
  { type: DeviceStat["type"]; color: string }
> = {
  mobile: { type: "Mobile", color: "#22D3EE" },
  desktop: { type: "Desktop", color: "#8B5CF6" },
  tablet: { type: "Tablet", color: "#F59E0B" },
  bot: { type: "Bot", color: "#6B7280" },
  unknown: { type: "Unknown", color: "#374151" },
};

function series(days: Schemas["DayClicks"][]): DailyPoint[] {
  return days.map((d) => ({ date: dayLabel(d.date), clicks: d.clicks }));
}

/** `previous` covers twice the range; its first half is the previous period. */
export function statsToView(
  stats: LinkStats,
  previous?: LinkStats,
): LinkStatsView {
  let rangeDeltaPct: number | null = null;
  if (previous) {
    const prior = previous.clicks_per_day
      .slice(0, previous.clicks_per_day.length - stats.clicks_per_day.length)
      .reduce((sum, d) => sum + d.clicks, 0);
    if (prior > 0) {
      rangeDeltaPct =
        Math.round(((stats.clicks_in_range - prior) / prior) * 1000) / 10;
    }
  }
  const countries: CountryStat[] = stats.top_countries.map((c) => ({
    code: /^[A-Z]{2}$/.test(c.country) ? c.country : "XX",
    name: countryName(c.country),
    clicks: c.clicks,
    percentage: c.percentage,
  }));
  const devices: DeviceStat[] = stats.devices.map((d) => {
    const style = DEVICE_STYLE[d.device] ?? DEVICE_STYLE.unknown;
    return { ...style, clicks: d.clicks, percentage: d.percentage };
  });
  return {
    days: stats.range.days,
    totalClicks: stats.total_clicks,
    clicksInRange: stats.clicks_in_range,
    rangeDeltaPct,
    dailySeries: series(stats.clicks_per_day),
    countries,
    devices,
    referrers: stats.top_referrers.map((r) => ({
      source: r.referrer,
      clicks: r.clicks,
      percentage: r.percentage,
    })),
  };
}

export function overviewToView(o: StatsOverview): OverviewView {
  return {
    days: o.range.days,
    links: o.links,
    totalClicks: o.total_clicks,
    clicksInRange: o.clicks_in_range,
    dailySeries: series(o.clicks_per_day),
    topLinks: o.top_links.map((t) => ({
      code: t.code,
      shortDisplay: stripScheme(t.short_url),
      targetUrl: t.target_url,
      clicks: t.clicks,
    })),
  };
}

export function tokenToItem(t: TokenOut): ApiTokenItem {
  return {
    id: t.id,
    name: t.name,
    prefix: t.prefix,
    scopes: t.scopes as ApiTokenItem["scopes"],
    created: formatDate(t.created_at),
    expires: t.expires_at ? formatDate(t.expires_at) : "Never",
    lastUsed: t.last_used_at ? relativeTime(t.last_used_at) : "Never",
  };
}

export function initials(name: string | null | undefined, email: string) {
  const source = (name ?? "").trim() || email.split("@")[0];
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

export function profileFrom(me: Schemas["AuthInfo"]): ProfileView {
  const email = me.user?.email ?? "admin";
  const name = me.user?.name ?? (me.user ? email.split("@")[0] : "Admin");
  return {
    name,
    email,
    initials: initials(me.user?.name, email),
    avatarUrl: me.user?.avatar_url ?? null,
    isAdmin: me.is_admin,
  };
}
