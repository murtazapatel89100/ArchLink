import { createStore, flush } from "solid-js";
import {
  type ApiStats,
  type AuthInfo,
  api,
  type Features,
  live,
  overviewSeries,
  type Profiles,
  toLinkItem,
  toServerProfile,
  toTokenItem,
  toUserItem,
  withStats,
} from "./api";
import {
  type ApiTokenItem,
  type DailyPoint,
  INITIAL_LINKS,
  INITIAL_PROFILES,
  INITIAL_TOKENS,
  INITIAL_USERS,
  type ServerProfile,
  type ShortLinkItem,
  type UserItem,
} from "./mock-data";

// App state for the UI. Inside Tauri (`live()`), the async actions below call the Rust commands
// (archlink-core) and store the results; everywhere else (browser dev, Storybook, tests) the store
// starts from the mock data and the async actions fall back to local mutations.

export type AuthMethod = "Google" | "API token";
export type ThemeSetting = "dark" | "light" | "system";

interface AppState {
  signedIn: boolean;
  authMethod: AuthMethod;
  isAdmin: boolean;
  links: ShortLinkItem[];
  tokens: ApiTokenItem[];
  users: UserItem[];
  profiles: ServerProfile[];
  activeProfileId: string;
  theme: ThemeSetting;
  sidebarCollapsed: boolean;
  offline: boolean;
  commandOpen: boolean;
  createModal: { open: boolean; initialUrl: string };
  /** Signed-in identity, shown in the sidebar footer. */
  account: { name: string; email: string } | null;
  /** Server features of the active profile (null until fetched). */
  features: Features | null;
  /** Daily clicks across all links for the analytics screen (null = not loaded / mock). */
  overview: {
    days: number;
    links: number;
    series: DailyPoint[];
    totalClicks: number;
    clicksInRange: number;
  } | null;
}

const LIVE = live();

const [state, setState] = createStore<AppState>({
  signedIn: !LIVE,
  authMethod: "Google",
  isAdmin: !LIVE,
  links: LIVE ? [] : INITIAL_LINKS,
  tokens: LIVE ? [] : INITIAL_TOKENS,
  users: LIVE ? [] : INITIAL_USERS,
  profiles: LIVE ? [] : INITIAL_PROFILES,
  activeProfileId: LIVE ? "" : INITIAL_PROFILES[0].id,
  theme: "dark",
  sidebarCollapsed: false,
  offline: false,
  commandOpen: false,
  createModal: { open: false, initialUrl: "" },
  account: null,
  features: null,
  overview: null,
});

export { state };

const NO_PROFILE: ServerProfile = {
  id: "",
  name: "No server",
  host: "not connected",
  url: "",
  isDefault: true,
  googleEnabled: false,
  authMethod: "API token",
  healthy: false,
};

export const activeProfile = () =>
  state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? NO_PROFILE;

export const findLinkByCode = (code: string) => state.links.find((l) => l.code === code);

/** Full short URL for copying: the server-reported one when live, else built from the host. */
export const shortUrlOf = (code: string) =>
  findLinkByCode(code)?.shortUrl ?? `https://${activeProfile().host}/${code}`;

export const actions = {
  signIn(method: AuthMethod) {
    setState((s) => {
      s.signedIn = true;
      s.authMethod = method;
    });
  },
  signOut() {
    setState((s) => {
      s.signedIn = false;
    });
  },
  setAdmin(isAdmin: boolean) {
    setState((s) => {
      s.isAdmin = isAdmin;
    });
  },

  addLink(link: ShortLinkItem) {
    setState((s) => {
      s.links.unshift(link);
    });
  },
  deleteLink(id: string) {
    setState((s) => {
      s.links = s.links.filter((l) => l.id !== id);
    });
  },

  createToken(token: ApiTokenItem) {
    setState((s) => {
      s.tokens.unshift(token);
    });
  },
  revokeToken(id: string) {
    setState((s) => {
      s.tokens = s.tokens.filter((t) => t.id !== id);
    });
  },

  toggleUserActive(id: string) {
    setState((s) => {
      const user = s.users.find((u) => u.id === id);
      if (user) user.active = !user.active;
    });
  },

  selectProfile(id: string) {
    const profile = state.profiles.find((p) => p.id === id);
    setState((s) => {
      s.activeProfileId = id;
      s.offline = profile ? !profile.healthy : false;
    });
    return profile;
  },
  addProfile(profile: ServerProfile) {
    setState((s) => {
      s.profiles.push(profile);
    });
  },
  removeProfile(id: string) {
    setState((s) => {
      s.profiles = s.profiles.filter((p) => p.id !== id);
    });
  },
  setDefaultProfile(id: string) {
    setState((s) => {
      for (const p of s.profiles) p.isDefault = p.id === id;
    });
  },

  setTheme(theme: ThemeSetting) {
    setState((s) => {
      s.theme = theme;
    });
  },
  toggleSidebar() {
    setState((s) => {
      s.sidebarCollapsed = !s.sidebarCollapsed;
    });
  },
  setOffline(offline: boolean) {
    setState((s) => {
      s.offline = offline;
    });
  },

  setCommandOpen(open: boolean | ((prev: boolean) => boolean)) {
    setState((s) => {
      s.commandOpen = typeof open === "function" ? open(s.commandOpen) : open;
    });
  },
  openCreateModal(initialUrl = "") {
    setState((s) => {
      s.createModal.open = true;
      s.createModal.initialUrl = initialUrl;
    });
  },
  closeCreateModal() {
    setState((s) => {
      s.createModal.open = false;
    });
  },

  // --- async actions: the API when live, local mock mutations otherwise ------------------------

  /** Load profiles and, when the active one has a valid credential, the signed-in data. */
  async bootstrap() {
    if (!LIVE) return;
    const profiles = await api.listProfiles();
    applyProfiles(profiles);
    if (!profiles.active) return;
    try {
      applyAuth(await api.whoami());
      await refreshAll();
    } catch {
      // No credential or it expired: stay on the login screen.
      await loadFeatures();
    }
  },

  async refreshLinks() {
    if (!LIVE) return;
    const page = await api.listLinks();
    setState((s) => {
      s.links = page.items.map(toLinkItem);
    });
  },
  async refreshTokens() {
    if (!LIVE) return;
    const tokens = await api.listTokens();
    setState((s) => {
      s.tokens = tokens.filter((t) => !t.revoked).map(toTokenItem);
    });
  },
  async refreshUsers() {
    if (!LIVE || !state.isAdmin) return;
    const users = await api.listUsers();
    setState((s) => {
      s.users = users.map(toUserItem);
    });
  },
  async refreshOverview(days = 30) {
    if (!LIVE) return;
    const overview = await api.getOverview(days);
    setState((s) => {
      s.overview = {
        days: overview.range.days,
        links: overview.links,
        series: overviewSeries(overview),
        totalClicks: overview.total_clicks,
        clicksInRange: overview.clicks_in_range,
      };
    });
  },

  /** Find or create the profile for `url` and make it active. Returns its id. */
  async useServer(url: string): Promise<string> {
    if (!LIVE) return state.activeProfileId;
    const normalized = url.trim().replace(/\/+$/, "");
    const existing = state.profiles.find((p) => canonicalUrl(p.url) === canonicalUrl(normalized));
    const profile = existing
      ? { id: existing.id, name: existing.name, base_url: existing.url }
      : { id: uniqueProfileId(normalized), name: hostLabel(normalized), base_url: normalized };
    if (!existing) applyProfiles(await api.saveProfile(profile));
    applyProfiles(await api.setActiveProfile(profile.id));
    await loadFeatures();
    return profile.id;
  },

  async loginWithToken(url: string, token: string) {
    if (!LIVE) return actions.signIn("API token");
    const id = await actions.useServer(url);
    applyAuth(await api.loginToken(id, token.trim()));
    await refreshAll();
  },
  async loginWithGoogle(url: string) {
    if (!LIVE) return actions.signIn("Google");
    const id = await actions.useServer(url);
    applyAuth(await api.loginGoogle(id));
    await refreshAll();
  },
  async signOutAsync() {
    if (!LIVE) return actions.signOut();
    await api.logout();
    clearSession();
  },
  async deleteAccountAsync() {
    if (!LIVE) return actions.signOut();
    await api.deleteAccount();
    clearSession();
  },

  /** Create a link; in mock mode the caller's locally built item is stored instead. */
  async createLinkAsync(
    input: { url: string; alias?: string; expiresAt?: Date },
    mock: () => ShortLinkItem,
  ): Promise<ShortLinkItem> {
    const item = LIVE
      ? toLinkItem(
          await api.createLink({
            url: input.url,
            alias: input.alias || undefined,
            expires_at: input.expiresAt?.toISOString(),
          }),
        )
      : mock();
    actions.addLink(item);
    return item;
  },
  async deleteLinkAsync(code: string) {
    if (LIVE) await api.deleteLink(code);
    const link = findLinkByCode(code);
    if (link) actions.deleteLink(link.id);
  },
  /** Fetch per-link stats for `days` and merge them into the stored link (live only). */
  async loadLinkStats(code: string, days: number): Promise<ApiStats | null> {
    if (!LIVE) return null;
    const stats = await api.getStats(code, days);
    setState((s) => {
      const i = s.links.findIndex((l) => l.code === code);
      // Assign in place: the detail screen is keyed on the link object.
      if (i >= 0) Object.assign(s.links[i], withStats({ ...s.links[i] }, stats));
    });
    return stats;
  },
  /** Make sure a link is in the store (deep links to codes beyond the first page). */
  async ensureLink(code: string) {
    if (!LIVE || findLinkByCode(code)) return;
    const link = await api.getLink(code);
    actions.addLink(toLinkItem(link));
  },

  /** Create a token and return its one-time secret. */
  async createTokenAsync(
    input: { name: string; scopes: string[]; expiresAt?: Date },
    mock: () => { item: ApiTokenItem; secret: string },
  ): Promise<string> {
    if (!LIVE) {
      const { item, secret } = mock();
      actions.createToken(item);
      return secret;
    }
    const created = await api.createToken({
      name: input.name,
      scopes: input.scopes,
      expires_at: input.expiresAt?.toISOString(),
    });
    actions.createToken(toTokenItem(created));
    return created.token;
  },
  async revokeTokenAsync(id: string) {
    if (LIVE) await api.revokeToken(id);
    actions.revokeToken(id);
  },

  async setUserActiveAsync(id: string, active: boolean) {
    if (LIVE) await api.setUserDisabled(id, !active);
    const user = state.users.find((u) => u.id === id);
    if (user && user.active !== active) actions.toggleUserActive(id);
  },

  /** Switch the active server; signs in again from the keychain when a credential is stored. */
  async selectProfileAsync(id: string) {
    if (!LIVE) return actions.selectProfile(id);
    applyProfiles(await api.setActiveProfile(id));
    clearData();
    try {
      applyAuth(await api.whoami());
      await refreshAll();
    } catch {
      setState((s) => {
        s.signedIn = false;
      });
      await loadFeatures();
    }
    return activeProfile();
  },
  async addProfileAsync(name: string, url: string) {
    if (!LIVE) {
      const profile = toServerProfile(
        { id: uniqueProfileId(url), name, base_url: url },
        state.activeProfileId,
      );
      actions.addProfile(profile);
      return profile;
    }
    const normalized = url.trim().replace(/\/+$/, "");
    const id = uniqueProfileId(normalized);
    applyProfiles(
      await api.saveProfile({ id, name: name || hostLabel(normalized), base_url: normalized }),
    );
    return state.profiles.find((p) => p.id === id);
  },
  async removeProfileAsync(id: string) {
    if (!LIVE) return actions.removeProfile(id);
    const wasActive = id === state.activeProfileId;
    applyProfiles(await api.deleteProfile(id));
    if (wasActive) clearSession();
  },
  async setDefaultProfileAsync(id: string) {
    if (!LIVE) return actions.setDefaultProfile(id);
    await actions.selectProfileAsync(id);
  },

  /** Health check of a profile; updates its `healthy` / `latencyMs`. */
  async testProfile(
    id: string,
  ): Promise<{ ok: boolean; latencyMs: number; version?: string; error?: string }> {
    if (!LIVE) {
      const profile = state.profiles.find((p) => p.id === id);
      return { ok: profile?.healthy ?? false, latencyMs: profile?.latencyMs ?? 0 };
    }
    const started = performance.now();
    let result: { ok: boolean; latencyMs: number; version?: string; error?: string };
    try {
      const health = await api.health(id);
      result = {
        ok: health.status === "ok",
        latencyMs: Math.round(performance.now() - started),
        version: health.version,
      };
    } catch (err) {
      result = { ok: false, latencyMs: 0, error: err instanceof Error ? err.message : String(err) };
    }
    setState((s) => {
      const p = s.profiles.find((x) => x.id === id);
      if (p) {
        p.healthy = result.ok;
        p.latencyMs = result.ok ? result.latencyMs : undefined;
      }
      if (id === s.activeProfileId) s.offline = !result.ok;
    });
    return result;
  },
};

// --- live-mode helpers -------------------------------------------------------------------------

function hostLabel(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function canonicalUrl(url: string): string {
  try {
    return new URL(url).href.replace(/\/+$/, "");
  } catch {
    return url;
  }
}

function uniqueProfileId(url: string): string {
  const base =
    hostLabel(url)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "server";
  let id = base;
  for (let n = 2; state.profiles.some((p) => p.id === id); n++) id = `${base}-${n}`;
  return id;
}

function applyProfiles(profiles: Profiles) {
  setState((s) => {
    const previous = new Map(s.profiles.map((p) => [p.id, p]));
    s.profiles = profiles.profiles.map((p) => {
      const old = previous.get(p.id);
      return toServerProfile(p, profiles.active, {
        googleEnabled: old?.googleEnabled,
        healthy: old?.healthy,
        latencyMs: old?.latencyMs,
        authMethod: old?.authMethod,
      });
    });
    s.activeProfileId = profiles.active ?? "";
  });
  // Callers read the profiles straight back (ids, active profile).
  flush();
}

async function loadFeatures() {
  try {
    const features = await api.features();
    setState((s) => {
      s.features = features;
      s.offline = false;
      const p = s.profiles.find((x) => x.id === s.activeProfileId);
      if (p) {
        p.googleEnabled = features.google;
        p.healthy = true;
      }
    });
  } catch {
    setState((s) => {
      s.features = null;
      s.offline = s.activeProfileId !== "";
      const p = s.profiles.find((x) => x.id === s.activeProfileId);
      if (p) p.healthy = false;
    });
  }
}

function applyAuth(info: AuthInfo) {
  const method: AuthMethod = info.kind === "session" ? "Google" : "API token";
  setState((s) => {
    s.signedIn = true;
    s.authMethod = method;
    s.isAdmin = info.is_admin;
    s.features = info.features;
    s.offline = false;
    s.account = info.user
      ? { name: info.user.name ?? info.user.email, email: info.user.email }
      : { name: info.kind === "admin_key" ? "Admin key" : "API token", email: "" };
    const p = s.profiles.find((x) => x.id === s.activeProfileId);
    if (p) {
      p.authMethod = method;
      p.googleEnabled = info.features.google;
      p.healthy = true;
    }
  }); // refreshAll() reads isAdmin straight away.
  flush();
}

/** Load everything the signed-in screens show; individual failures (e.g. missing scope) are ignored. */
async function refreshAll() {
  await Promise.allSettled([
    actions.refreshLinks(),
    actions.refreshTokens(),
    actions.refreshUsers(),
    actions.refreshOverview(),
  ]);
}

function clearData() {
  setState((s) => {
    s.links = [];
    s.tokens = [];
    s.users = [];
    s.overview = null;
    s.account = null;
  });
}

function clearSession() {
  clearData();
  setState((s) => {
    s.signedIn = false;
    s.isAdmin = false;
  });
}
