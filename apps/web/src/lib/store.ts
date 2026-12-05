"use client";

import {
  type ApiTokenItem,
  INITIAL_LINKS,
  INITIAL_TOKENS,
  type ShortLinkItem,
} from "./mock-data";
import { createPersistedStore, usePersistedStore } from "./persisted-store";

// Signed-in workspace data (mocked). The action functions are the seam where API calls go later.

const linksStore = createPersistedStore<ShortLinkItem[]>(
  "archlink:links",
  INITIAL_LINKS,
);
const tokensStore = createPersistedStore<ApiTokenItem[]>(
  "archlink:tokens",
  INITIAL_TOKENS,
);

export const useLinks = () => usePersistedStore(linksStore);
export const useTokens = () => usePersistedStore(tokensStore);

export const findLink = (links: ShortLinkItem[], code: string) =>
  links.find((l) => l.code === code);

export const actions = {
  addLink(link: ShortLinkItem) {
    linksStore.set((prev) => [link, ...prev]);
  },
  deleteLink(id: string) {
    linksStore.set((prev) => prev.filter((l) => l.id !== id));
  },
  createToken(token: ApiTokenItem) {
    tokensStore.set((prev) => [token, ...prev]);
  },
  revokeToken(id: string) {
    tokensStore.set((prev) => prev.filter((t) => t.id !== id));
  },
  /** Restore the demo data (used by Settings → "Reset demo data"). */
  resetDemoData() {
    linksStore.set(INITIAL_LINKS);
    tokensStore.set(INITIAL_TOKENS);
  },
};
