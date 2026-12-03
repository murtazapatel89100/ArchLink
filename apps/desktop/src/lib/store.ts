import { createStore } from "solid-js";
import {
  type ApiTokenItem,
  INITIAL_LINKS,
  INITIAL_PROFILES,
  INITIAL_TOKENS,
  INITIAL_USERS,
  type ServerProfile,
  type ShortLinkItem,
  type UserItem,
} from "./mock-data";

// App state for the UI. Everything here is mock data today; the action functions are the
// seam where Tauri `invoke()` calls into archlink-core will be wired in later.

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
}

const [state, setState] = createStore<AppState>({
  signedIn: true,
  authMethod: "Google",
  isAdmin: true,
  links: INITIAL_LINKS,
  tokens: INITIAL_TOKENS,
  users: INITIAL_USERS,
  profiles: INITIAL_PROFILES,
  activeProfileId: INITIAL_PROFILES[0].id,
  theme: "dark",
  sidebarCollapsed: false,
  offline: false,
  commandOpen: false,
  createModal: { open: false, initialUrl: "" },
});

export { state };

export const activeProfile = () =>
  state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0];

export const findLinkByCode = (code: string) => state.links.find((l) => l.code === code);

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
};
