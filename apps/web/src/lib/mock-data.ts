export type LinkStatus = "active" | "expiring" | "expired";

export interface CountryStat {
  code: "IN" | "US" | "DE" | "GB" | "XX";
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

export interface DailyPoint {
  date: string;
  clicks: number;
}

export interface ShortLinkItem {
  id: string;
  code: string;
  targetUrl: string;
  domain: string;
  clicks: number;
  rangeDeltaPct: number;
  sparkline: number[];
  createdRelative: string;
  createdAt: string;
  expiresLabel: string;
  expiredDateText?: string;
  status: LinkStatus;
  isCustomAlias: boolean;
  createdBy: string;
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

export interface UserItem {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: "Admin" | "Member";
  lastLogin: string;
  linksCount: number;
  active: boolean;
}

export interface ServerProfile {
  id: string;
  name: string;
  host: string;
  url: string;
  isDefault: boolean;
  googleEnabled: boolean;
  authMethod: "Google" | "API token";
  healthy: boolean;
  latencyMs?: number;
}

export const RESERVED_WORDS = new Set([
  "docs",
  "api",
  "admin",
  "login",
  "logout",
  "settings",
  "tokens",
  "users",
  "analytics",
  "new",
  "health",
  "static",
]);

const makeDailySeries = (base: number[], labels?: string[]): DailyPoint[] => {
  const days = [
    "05 Feb",
    "06 Feb",
    "07 Feb",
    "08 Feb",
    "09 Feb",
    "10 Feb",
    "11 Feb",
    "12 Feb",
    "13 Feb",
    "14 Feb",
    "15 Feb",
    "16 Feb",
    "17 Feb",
    "18 Feb",
    "19 Feb",
    "20 Feb",
    "21 Feb",
    "22 Feb",
    "23 Feb",
    "24 Feb",
    "25 Feb",
    "26 Feb",
    "27 Feb",
    "28 Feb",
    "01 Mar",
    "02 Mar",
    "03 Mar",
    "04 Mar",
    "05 Mar",
    "06 Mar",
  ];
  return base.map((clicks, idx) => ({
    date: labels?.[idx] ?? days[idx % days.length],
    clicks,
  }));
};

export const INITIAL_LINKS: ShortLinkItem[] = [
  {
    id: "lnk-1",
    code: "aB3xY9k",
    targetUrl: "https://github.com/murtazapatel89100/ArchCalc/releases",
    domain: "github.com",
    clicks: 1284,
    rangeDeltaPct: 18.4,
    sparkline: [24, 31, 28, 45, 52, 48, 63, 79, 71, 88, 94, 82, 106, 118],
    createdRelative: "2h ago",
    createdAt: "06 Mar 2026, 14:22 UTC",
    expiresLabel: "Never",
    status: "active",
    isCustomAlias: false,
    createdBy: "murtaza@example.com",
    dailySeries: makeDailySeries([
      22, 28, 25, 34, 31, 40, 38, 44, 51, 46, 39, 48, 56, 62, 58, 49, 64, 72,
      68, 75, 83, 79, 91, 86, 94, 88, 102, 97, 112, 118,
    ]),
    countries: [
      { code: "IN", name: "India", clicks: 488, percentage: 38.0 },
      { code: "US", name: "United States", clicks: 372, percentage: 29.0 },
      { code: "DE", name: "Germany", clicks: 193, percentage: 15.0 },
      { code: "GB", name: "United Kingdom", clicks: 141, percentage: 11.0 },
      { code: "XX", name: "Unknown", clicks: 90, percentage: 7.0 },
    ],
    devices: [
      { type: "Desktop", clicks: 668, percentage: 52, color: "#8B5CF6" },
      { type: "Mobile", clicks: 437, percentage: 34, color: "#22D3EE" },
      { type: "Tablet", clicks: 90, percentage: 7, color: "#F59E0B" },
      { type: "Bot", clicks: 64, percentage: 5, color: "#6B7280" },
      { type: "Unknown", clicks: 25, percentage: 2, color: "#374151" },
    ],
    referrers: [
      { source: "github.com", clicks: 462, percentage: 36.0 },
      { source: "direct", clicks: 334, percentage: 26.0 },
      { source: "news.ycombinator.com", clicks: 244, percentage: 19.0 },
      { source: "twitter.com", clicks: 154, percentage: 12.0 },
      { source: "linkedin.com", clicks: 90, percentage: 7.0 },
    ],
  },
  {
    id: "lnk-2",
    code: "promo",
    targetUrl: "https://example.com/winter-sale-2026?utm_source=newsletter",
    domain: "example.com",
    clicks: 842,
    rangeDeltaPct: 12.1,
    sparkline: [14, 19, 38, 64, 92, 81, 67, 54, 62, 58, 49, 44, 51, 47],
    createdRelative: "4d ago",
    createdAt: "02 Mar 2026, 09:15 UTC",
    expiresLabel: "Expires in 3d",
    status: "expiring",
    isCustomAlias: true,
    createdBy: "murtaza@example.com",
    dailySeries: makeDailySeries([
      8, 12, 15, 18, 14, 22, 26, 31, 29, 34, 42, 68, 84, 76, 61, 54, 48, 52, 44,
      39, 45, 51, 47, 43, 38, 42, 49, 46, 51, 47,
    ]),
    countries: [
      { code: "US", name: "United States", clicks: 354, percentage: 42.0 },
      { code: "IN", name: "India", clicks: 219, percentage: 26.0 },
      { code: "GB", name: "United Kingdom", clicks: 135, percentage: 16.0 },
      { code: "DE", name: "Germany", clicks: 92, percentage: 11.0 },
      { code: "XX", name: "Unknown", clicks: 42, percentage: 5.0 },
    ],
    devices: [
      { type: "Mobile", clicks: 514, percentage: 61, color: "#22D3EE" },
      { type: "Desktop", clicks: 244, percentage: 29, color: "#8B5CF6" },
      { type: "Tablet", clicks: 50, percentage: 6, color: "#F59E0B" },
      { type: "Bot", clicks: 25, percentage: 3, color: "#6B7280" },
      { type: "Unknown", clicks: 9, percentage: 1, color: "#374151" },
    ],
    referrers: [
      { source: "direct", clicks: 387, percentage: 46.0 },
      { source: "twitter.com", clicks: 236, percentage: 28.0 },
      { source: "linkedin.com", clicks: 126, percentage: 15.0 },
      { source: "news.ycombinator.com", clicks: 59, percentage: 7.0 },
      { source: "github.com", clicks: 34, percentage: 4.0 },
    ],
  },
  {
    id: "lnk-3",
    code: "talk-slides",
    targetUrl:
      "https://speakerdeck.com/murtazapatel/rust-tauri-desktop-architecture",
    domain: "speakerdeck.com",
    clicks: 57,
    rangeDeltaPct: -64.0,
    sparkline: [12, 18, 9, 7, 5, 3, 2, 1, 0, 0, 0, 0, 0, 0],
    createdRelative: "2mo ago",
    createdAt: "05 Jan 2026, 17:40 UTC",
    expiresLabel: "Expired",
    expiredDateText: "12 Jan 2027",
    status: "expired",
    isCustomAlias: true,
    createdBy: "murtaza@example.com",
    dailySeries: makeDailySeries([
      11, 14, 9, 7, 6, 4, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0,
    ]),
    countries: [
      { code: "DE", name: "Germany", clicks: 24, percentage: 42.1 },
      { code: "IN", name: "India", clicks: 15, percentage: 26.3 },
      { code: "US", name: "United States", clicks: 11, percentage: 19.3 },
      { code: "GB", name: "United Kingdom", clicks: 5, percentage: 8.8 },
      { code: "XX", name: "Unknown", clicks: 2, percentage: 3.5 },
    ],
    devices: [
      { type: "Desktop", clicks: 39, percentage: 68, color: "#8B5CF6" },
      { type: "Mobile", clicks: 14, percentage: 25, color: "#22D3EE" },
      { type: "Tablet", clicks: 2, percentage: 4, color: "#F59E0B" },
      { type: "Bot", clicks: 2, percentage: 3, color: "#6B7280" },
      { type: "Unknown", clicks: 0, percentage: 0, color: "#374151" },
    ],
    referrers: [
      { source: "twitter.com", clicks: 27, percentage: 47.4 },
      { source: "direct", clicks: 18, percentage: 31.6 },
      { source: "linkedin.com", clicks: 8, percentage: 14.0 },
      { source: "github.com", clicks: 4, percentage: 7.0 },
    ],
  },
  {
    id: "lnk-4",
    code: "q4-report",
    targetUrl:
      "https://drive.google.com/file/d/19xArchSuiteMetricsQ4Review/view",
    domain: "drive.google.com",
    clicks: 0,
    rangeDeltaPct: 0,
    sparkline: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    createdRelative: "18m ago",
    createdAt: "06 Mar 2026, 16:04 UTC",
    expiresLabel: "Never",
    status: "active",
    isCustomAlias: true,
    createdBy: "murtaza@example.com",
    dailySeries: [],
    countries: [],
    devices: [],
    referrers: [],
  },
  {
    id: "lnk-5",
    code: "k9Lm2Qp",
    targetUrl:
      "https://github.com/murtazapatel89100/ArchLink/blob/main/README.md",
    domain: "github.com",
    clicks: 419,
    rangeDeltaPct: 24.6,
    sparkline: [8, 12, 15, 14, 21, 29, 26, 33, 38, 41, 35, 46, 50, 51],
    createdRelative: "6d ago",
    createdAt: "28 Feb 2026, 11:10 UTC",
    expiresLabel: "Never",
    status: "active",
    isCustomAlias: false,
    createdBy: "aarav@example.com",
    dailySeries: makeDailySeries([
      5, 7, 6, 9, 11, 10, 12, 14, 13, 15, 12, 16, 18, 17, 19, 15, 21, 23, 20,
      24, 26, 22, 28, 25, 29, 31, 27, 34, 36, 38,
    ]),
    countries: [
      { code: "IN", name: "India", clicks: 168, percentage: 40.1 },
      { code: "US", name: "United States", clicks: 121, percentage: 28.9 },
      { code: "DE", name: "Germany", clicks: 67, percentage: 16.0 },
      { code: "GB", name: "United Kingdom", clicks: 42, percentage: 10.0 },
      { code: "XX", name: "Unknown", clicks: 21, percentage: 5.0 },
    ],
    devices: [
      { type: "Desktop", clicks: 272, percentage: 65, color: "#8B5CF6" },
      { type: "Mobile", clicks: 109, percentage: 26, color: "#22D3EE" },
      { type: "Tablet", clicks: 17, percentage: 4, color: "#F59E0B" },
      { type: "Bot", clicks: 17, percentage: 4, color: "#6B7280" },
      { type: "Unknown", clicks: 4, percentage: 1, color: "#374151" },
    ],
    referrers: [
      { source: "news.ycombinator.com", clicks: 176, percentage: 42.0 },
      { source: "github.com", clicks: 134, percentage: 32.0 },
      { source: "direct", clicks: 67, percentage: 16.0 },
      { source: "twitter.com", clicks: 42, percentage: 10.0 },
    ],
  },
  {
    id: "lnk-6",
    code: "changelog",
    targetUrl: "https://archsuite.dev/archlink/changelog#v1-4-2",
    domain: "archsuite.dev",
    clicks: 312,
    rangeDeltaPct: 9.3,
    sparkline: [11, 14, 13, 18, 22, 19, 25, 24, 21, 28, 27, 30, 29, 31],
    createdRelative: "12d ago",
    createdAt: "22 Feb 2026, 20:05 UTC",
    expiresLabel: "Never",
    status: "active",
    isCustomAlias: true,
    createdBy: "murtaza@example.com",
    dailySeries: makeDailySeries([
      4, 6, 8, 7, 9, 11, 10, 12, 9, 10, 11, 13, 12, 10, 14, 11, 12, 15, 13, 14,
      16, 12, 15, 14, 17, 15, 18, 16, 19, 21,
    ]),
    countries: [
      { code: "US", name: "United States", clicks: 118, percentage: 37.8 },
      { code: "IN", name: "India", clicks: 94, percentage: 30.1 },
      { code: "GB", name: "United Kingdom", clicks: 50, percentage: 16.0 },
      { code: "DE", name: "Germany", clicks: 34, percentage: 10.9 },
      { code: "XX", name: "Unknown", clicks: 16, percentage: 5.2 },
    ],
    devices: [
      { type: "Desktop", clicks: 203, percentage: 65, color: "#8B5CF6" },
      { type: "Mobile", clicks: 87, percentage: 28, color: "#22D3EE" },
      { type: "Tablet", clicks: 12, percentage: 4, color: "#F59E0B" },
      { type: "Bot", clicks: 10, percentage: 3, color: "#6B7280" },
      { type: "Unknown", clicks: 0, percentage: 0, color: "#374151" },
    ],
    referrers: [
      { source: "direct", clicks: 144, percentage: 46.2 },
      { source: "github.com", clicks: 98, percentage: 31.4 },
      { source: "twitter.com", clicks: 70, percentage: 22.4 },
    ],
  },
  {
    id: "lnk-7",
    code: "xR7vN4p",
    targetUrl: "https://crates.io/crates/tauri-plugin-global-shortcut",
    domain: "crates.io",
    clicks: 168,
    rangeDeltaPct: 5.2,
    sparkline: [4, 6, 8, 7, 11, 9, 13, 12, 14, 16, 15, 18, 17, 18],
    createdRelative: "19d ago",
    createdAt: "15 Feb 2026, 08:48 UTC",
    expiresLabel: "Never",
    status: "active",
    isCustomAlias: false,
    createdBy: "elena@example.com",
    dailySeries: makeDailySeries([
      2, 3, 4, 3, 5, 4, 6, 5, 7, 6, 5, 8, 7, 6, 8, 7, 9, 8, 7, 10, 9, 8, 11, 9,
      10, 12, 11, 13, 12, 14,
    ]),
    countries: [
      { code: "DE", name: "Germany", clicks: 64, percentage: 38.1 },
      { code: "US", name: "United States", clicks: 52, percentage: 31.0 },
      { code: "IN", name: "India", clicks: 30, percentage: 17.9 },
      { code: "GB", name: "United Kingdom", clicks: 15, percentage: 8.9 },
      { code: "XX", name: "Unknown", clicks: 7, percentage: 4.1 },
    ],
    devices: [
      { type: "Desktop", clicks: 138, percentage: 82, color: "#8B5CF6" },
      { type: "Mobile", clicks: 22, percentage: 13, color: "#22D3EE" },
      { type: "Bot", clicks: 8, percentage: 5, color: "#6B7280" },
      { type: "Tablet", clicks: 0, percentage: 0, color: "#F59E0B" },
      { type: "Unknown", clicks: 0, percentage: 0, color: "#374151" },
    ],
    referrers: [
      { source: "github.com", clicks: 89, percentage: 53.0 },
      { source: "direct", clicks: 52, percentage: 31.0 },
      { source: "news.ycombinator.com", clicks: 27, percentage: 16.0 },
    ],
  },
];

export const GLOBAL_DAILY_CLICKS: DailyPoint[] = [
  { date: "05 Feb", clicks: 64 },
  { date: "06 Feb", clicks: 82 },
  { date: "07 Feb", clicks: 76 },
  { date: "08 Feb", clicks: 94 },
  { date: "09 Feb", clicks: 88 },
  { date: "10 Feb", clicks: 112 },
  { date: "11 Feb", clicks: 108 },
  { date: "12 Feb", clicks: 125 },
  { date: "13 Feb", clicks: 139 },
  { date: "14 Feb", clicks: 131 },
  { date: "15 Feb", clicks: 118 },
  { date: "16 Feb", clicks: 154 },
  { date: "17 Feb", clicks: 186 },
  { date: "18 Feb", clicks: 198 },
  { date: "19 Feb", clicks: 174 },
  { date: "20 Feb", clicks: 156 },
  { date: "21 Feb", clicks: 179 },
  { date: "22 Feb", clicks: 192 },
  { date: "23 Feb", clicks: 177 },
  { date: "24 Feb", clicks: 188 },
  { date: "25 Feb", clicks: 204 },
  { date: "26 Feb", clicks: 196 },
  { date: "27 Feb", clicks: 221 },
  { date: "28 Feb", clicks: 209 },
  { date: "01 Mar", clicks: 228 },
  { date: "02 Mar", clicks: 215 },
  { date: "03 Mar", clicks: 247 },
  { date: "04 Mar", clicks: 239 },
  { date: "05 Mar", clicks: 268 },
  { date: "06 Mar", clicks: 284 },
];

export const INITIAL_TOKENS: ApiTokenItem[] = [
  {
    id: "tok-1",
    name: "laptop-cli",
    prefix: "alk_Xr4pQ2…",
    scopes: ["links:read", "links:write", "stats:read"],
    created: "14 Jan 2026",
    expires: "14 Jan 2027",
    lastUsed: "12m ago",
  },
  {
    id: "tok-2",
    name: "github-actions",
    prefix: "alk_9mKp7T…",
    scopes: ["links:write"],
    created: "03 Feb 2026",
    expires: "03 Aug 2026",
    lastUsed: "2d ago",
  },
  {
    id: "tok-3",
    name: "raycast-script",
    prefix: "alk_Vz2nL8…",
    scopes: ["links:read", "links:write"],
    created: "19 Feb 2026",
    expires: "Never",
    lastUsed: "1h ago",
  },
];

export const INITIAL_USERS: UserItem[] = [
  {
    id: "usr-1",
    name: "Murtaza Patel",
    initials: "MP",
    email: "murtaza@example.com",
    role: "Admin",
    lastLogin: "Just now",
    linksCount: 94,
    active: true,
  },
  {
    id: "usr-2",
    name: "Aarav Sharma",
    initials: "AS",
    email: "aarav@example.com",
    role: "Member",
    lastLogin: "3h ago",
    linksCount: 28,
    active: true,
  },
  {
    id: "usr-3",
    name: "Elena Rostova",
    initials: "ER",
    email: "elena@example.com",
    role: "Member",
    lastLogin: "Yesterday",
    linksCount: 15,
    active: true,
  },
  {
    id: "usr-4",
    name: "Liam O'Connor",
    initials: "LO",
    email: "liam@example.com",
    role: "Member",
    lastLogin: "24d ago",
    linksCount: 0,
    active: false,
  },
];

export const INITIAL_PROFILES: ServerProfile[] = [
  {
    id: "srv-1",
    name: "Home server",
    host: "l.murtazapatel.dev",
    url: "https://l.murtazapatel.dev",
    isDefault: true,
    googleEnabled: true,
    authMethod: "Google",
    healthy: true,
    latencyMs: 18,
  },
  {
    id: "srv-2",
    name: "Arch Suite Cloud",
    host: "arch.link",
    url: "https://arch.link",
    isDefault: false,
    googleEnabled: true,
    authMethod: "API token",
    healthy: true,
    latencyMs: 42,
  },
  {
    id: "srv-3",
    name: "Homelab Staging",
    host: "links.lan.local",
    url: "http://links.lan.local:8080",
    isDefault: false,
    googleEnabled: false,
    authMethod: "API token",
    healthy: false,
  },
];

export interface MockUser {
  name: string;
  email: string;
  initials: string;
  avatarUrl?: string;
}

/** The signed-in user while Google sign-in is mocked. */
export const MOCK_USER: MockUser = {
  name: "Murtaza Patel",
  email: "murtaza@example.com",
  initials: "MP",
};
