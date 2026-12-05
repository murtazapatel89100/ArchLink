"use client";

import { createPersistedStore, usePersistedStore } from "./persisted-store";
import { site } from "./site";

// Links created without signing in. They live only in this browser's storage (mocked — the API will
// own them later), expire after `site.guestLinkTtlDays`, and have no stats.

export interface GuestLink {
  code: string;
  targetUrl: string;
  createdAt: string; // ISO
  expiresAt: string; // ISO
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_KEPT = 20;

const store = createPersistedStore<GuestLink[]>("archlink:guest-links", []);

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export function randomCode(length = 7) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => BASE62[b % 62]).join("");
}

/** Guest links that haven't expired yet, newest first. */
export function useGuestLinks(now = Date.now()) {
  return usePersistedStore(store).filter(
    (l) => new Date(l.expiresAt).getTime() > now,
  );
}

export function createGuestLink(targetUrl: string): GuestLink {
  const createdAt = new Date();
  const link: GuestLink = {
    code: randomCode(),
    targetUrl,
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(
      createdAt.getTime() + site.guestLinkTtlDays * DAY_MS,
    ).toISOString(),
  };
  store.set((prev) =>
    [
      link,
      ...prev.filter((l) => new Date(l.expiresAt).getTime() > Date.now()),
    ].slice(0, MAX_KEPT),
  );
  return link;
}

export function forgetGuestLink(code: string) {
  store.set((prev) => prev.filter((l) => l.code !== code));
}

export function shortUrlFor(code: string) {
  return `${site.shortHost}/${code}`;
}

/** "in 6 days", "in 5 hours", … */
export function expiresIn(expiresAt: string, now = Date.now()) {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return "expired";
  const days = Math.floor(ms / DAY_MS);
  if (days >= 1) return `in ${days} day${days === 1 ? "" : "s"}`;
  const hours = Math.max(1, Math.floor(ms / (60 * 60 * 1000)));
  return `in ${hours} hour${hours === 1 ? "" : "s"}`;
}
