import { createStore } from "solid-js/store";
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
    setState({ signedIn: true, authMethod: method });
  },
  signOut() {
    setState({ signedIn: false });
  },
  setAdmin(isAdmin: boolean) {
    setState({ isAdmin });
  },

  addLink(link: ShortLinkItem) {
    setState("links", (prev) => [link, ...prev]);
  },
  deleteLink(id: string) {
    setState("links", (prev) => prev.filter((l) => l.id !== id));
  },

  createToken(token: ApiTokenItem) {
    setState("tokens", (prev) => [token, ...prev]);
  },
  revokeToken(id: string) {
    setState("tokens", (prev) => prev.filter((t) => t.id !== id));
  },

  toggleUserActive(id: string) {
    setState(
      "users",
      (u) => u.id === id,
      "active",
      (active) => !active,
    );
  },

  selectProfile(id: string) {
    const profile = state.profiles.find((p) => p.id === id);
    setState({ activeProfileId: id, offline: profile ? !profile.healthy : false });
    return profile;
  },
  addProfile(profile: ServerProfile) {
    setState("profiles", (prev) => [...prev, profile]);
  },
  removeProfile(id: string) {
    setState("profiles", (prev) => prev.filter((p) => p.id !== id));
  },
  setDefaultProfile(id: string) {
    setState("profiles", {}, (p) => ({ isDefault: p.id === id }));
  },

  setTheme(theme: ThemeSetting) {
    setState({ theme });
  },
  toggleSidebar() {
    setState("sidebarCollapsed", (v) => !v);
  },
  setOffline(offline: boolean) {
    setState({ offline });
  },

  setCommandOpen(open: boolean | ((prev: boolean) => boolean)) {
    setState("commandOpen", open);
  },
  openCreateModal(initialUrl = "") {
    setState("createModal", { open: true, initialUrl });
  },
  closeCreateModal() {
    setState("createModal", "open", false);
  },
};
