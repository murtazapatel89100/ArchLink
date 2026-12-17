import { describe, expect, it } from "vitest";
import {
  type ApiLink,
  type ApiStats,
  linkStatus,
  relativeTime,
  toLinkItem,
  toTokenItem,
  toUserItem,
  withStats,
} from "./api";

const NOW = Date.parse("2026-12-17T12:00:00Z");

const link = (over: Partial<ApiLink> = {}): ApiLink => ({
  code: "promo",
  short_url: "http://localhost:8000/promo",
  target_url: "https://www.example.com/a",
  is_custom: true,
  is_guest: false,
  created_at: "2026-12-17T10:00:00Z",
  expires_at: null,
  is_expired: false,
  click_count: 12,
  owner: { id: "u1", email: "a@example.com" },
  sparkline: [0, 1, 2],
  ...over,
});

describe("api adapters", () => {
  it("formats relative times", () => {
    expect(relativeTime("2026-12-17T11:59:40Z", NOW)).toBe("Just now");
    expect(relativeTime("2026-12-17T11:15:00Z", NOW)).toBe("45m ago");
    expect(relativeTime("2026-12-17T07:00:00Z", NOW)).toBe("5h ago");
    expect(relativeTime("2026-12-10T12:00:00Z", NOW)).toBe("7d ago");
  });

  it("derives link status from expiry", () => {
    expect(linkStatus(link(), NOW)).toBe("active");
    expect(linkStatus(link({ expires_at: "2026-12-20T00:00:00Z" }), NOW)).toBe("expiring");
    expect(linkStatus(link({ expires_at: "2027-06-01T00:00:00Z" }), NOW)).toBe("active");
    expect(linkStatus(link({ is_expired: true }), NOW)).toBe("expired");
  });

  it("maps a link", () => {
    const item = toLinkItem(link());
    expect(item).toMatchObject({
      id: "promo",
      code: "promo",
      shortUrl: "http://localhost:8000/promo",
      domain: "example.com",
      clicks: 12,
      sparkline: [0, 1, 2],
      isCustomAlias: true,
      createdBy: "a@example.com",
      expiresLabel: "Never",
    });
    expect(toLinkItem(link({ sparkline: null })).sparkline).toHaveLength(14);
  });

  it("merges stats into a link", () => {
    const stats: ApiStats = {
      code: "promo",
      total_clicks: 40,
      clicks_in_range: 3,
      range: { from: "2026-12-16", to: "2026-12-17", days: 2 },
      clicks_per_day: [
        { date: "2026-12-16", clicks: 1 },
        { date: "2026-12-17", clicks: 2 },
      ],
      top_countries: [
        { country: "FR", clicks: 2, percentage: 66.7 },
        { country: "unknown", clicks: 1, percentage: 33.3 },
      ],
      devices: [{ device: "mobile", clicks: 3, percentage: 100 }],
      top_referrers: [{ referrer: "github.com", clicks: 3, percentage: 100 }],
    };
    const item = withStats(toLinkItem(link()), stats);
    expect(item.clicks).toBe(40);
    expect(item.statsDays).toBe(2);
    expect(item.dailySeries.map((d) => d.clicks)).toEqual([1, 2]);
    expect(item.countries.map((c) => c.code)).toEqual(["FR", "XX"]);
    expect(item.countries[1].name).toBe("Unknown");
    expect(item.devices[0]).toMatchObject({ type: "Mobile", clicks: 3 });
    expect(item.referrers[0].source).toBe("github.com");
  });

  it("maps tokens and users", () => {
    const token = toTokenItem({
      id: "t1",
      name: "ci",
      prefix: "alk_abcd",
      scopes: ["links:read"],
      created_at: "2026-12-01T00:00:00Z",
      expires_at: null,
      last_used_at: null,
      revoked: false,
    });
    expect(token).toMatchObject({ prefix: "alk_abcd…", expires: "Never", lastUsed: "Never" });

    const user = toUserItem({
      id: "u1",
      email: "jane.doe@example.com",
      name: null,
      avatar_url: null,
      role: "admin",
      created_at: "2026-12-01T00:00:00Z",
      last_login_at: null,
      disabled: true,
      links_count: 3,
    });
    expect(user).toMatchObject({ initials: "JD", role: "Admin", active: false, linksCount: 3 });
  });
});
