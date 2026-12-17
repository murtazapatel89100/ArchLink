"use client";

import { useSyncExternalStore } from "react";
import type { GuestLinkView } from "./view";

// Guest links created from the landing page. The API owns them; this browser only remembers which
// ones it created (localStorage) so the "recent links" list survives a reload.

export type GuestLink = GuestLinkView;

const KEY = "archlink:guest-links:v2";
const MAX_KEPT = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
const EMPTY: GuestLink[] = [];

let state: GuestLink[] | null = null;
const listeners = new Set<() => void>();

function read(): GuestLink[] {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    state = raw ? (JSON.parse(raw) as GuestLink[]) : [];
  } catch {
    state = [];
  }
  return state;
}

function write(next: GuestLink[]) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode / quota: keep it in memory for this visit.
  }
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const alive = (l: GuestLink, now = Date.now()) =>
  new Date(l.expiresAt).getTime() > now;

/** Guest links from this browser that haven't expired yet, newest first. */
export function useGuestLinks() {
  const links = useSyncExternalStore(subscribe, read, () => EMPTY);
  return links.filter((l) => alive(l));
}

export function rememberGuestLink(link: GuestLink) {
  write(
    [link, ...read().filter((l) => l.code !== link.code && alive(l))].slice(
      0,
      MAX_KEPT,
    ),
  );
}

export function forgetGuestLink(code: string) {
  write(read().filter((l) => l.code !== code));
}

export function displayUrl(shortUrl: string) {
  return shortUrl.replace(/^https?:\/\//, "");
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
