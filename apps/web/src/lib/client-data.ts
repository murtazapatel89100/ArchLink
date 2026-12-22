"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getProfile, getShortHost, listLinks } from "./actions";
import type { ActionError, ProfileView, Result, ShortLinkItem } from "./view";

// Small client caches for data several dashboard components share (the sidebar count, the command
// palette and the links table all read the same list). Everything else loads per page via useAction.

interface Cache<T> {
  data: T | null;
  error: ActionError | null;
  loading: boolean;
}

function createCache<T>(load: () => Promise<Result<T>>) {
  let state: Cache<T> = { data: null, error: null, loading: false };
  let started = false;
  const listeners = new Set<() => void>();
  const emit = (next: Cache<T>) => {
    state = next;
    for (const l of listeners) l();
  };
  const refresh = async () => {
    started = true;
    emit({ ...state, loading: true });
    const res = await load();
    emit(
      res.ok
        ? { data: res.data, error: null, loading: false }
        : { data: state.data, error: res.error, loading: false },
    );
  };
  const initial: Cache<T> = { data: null, error: null, loading: true };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!started) void refresh();
      return () => listeners.delete(listener);
    },
    get: () => (started ? state : initial),
    server: () => initial,
    refresh,
    update(fn: (data: T) => T) {
      if (state.data !== null) emit({ ...state, data: fn(state.data) });
    },
    reset() {
      started = false;
      state = { data: null, error: null, loading: false };
    },
  };
}

const links = createCache(() => listLinks());
const profile = createCache(() => getProfile());
const shortHost = createCache(() => getShortHost());

export function useLinks() {
  return useSyncExternalStore(links.subscribe, links.get, links.server);
}

export function useProfile() {
  return useSyncExternalStore(profile.subscribe, profile.get, profile.server);
}

/**
 * Host short links are served from, e.g. "archlink.murtazapatel.dev"; empty until loaded. Taken from the
 * user's links when there are any (the API builds those from PUBLIC_BASE_URL), otherwise from
 * ARCHLINK_API_URL, which can differ behind a private network (e.g. docker-compose's http://api:8000).
 */
export function useShortHost() {
  const fromLinks = useLinks().data?.[0]?.shortDisplay.split("/")[0];
  const fromApi = useSyncExternalStore(
    shortHost.subscribe,
    shortHost.get,
    shortHost.server,
  ).data;
  return fromLinks ?? fromApi ?? "";
}

export const linksCache = {
  refresh: links.refresh,
  add: (item: ShortLinkItem) => links.update((items) => [item, ...items]),
  remove: (code: string) =>
    links.update((items) => items.filter((l) => l.code !== code)),
};

/** Forget everything cached for the signed-in user (call before signing out). */
export function resetClientData() {
  links.reset();
  profile.reset();
}

export type { ProfileView };

/** Run a server action when `key` changes; `reload` runs it again. */
export function useAction<T>(load: () => Promise<Result<T>>, key: string) {
  const [state, setState] = useState<Cache<T> & { key: string | null }>({
    data: null,
    error: null,
    loading: true,
    key: null,
  });
  const [nonce, setNonce] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` identifies the request
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    load().then((res) => {
      if (cancelled) return;
      setState(
        res.ok
          ? { data: res.data, error: null, loading: false, key }
          : { data: null, error: res.error, loading: false, key },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [key, nonce]);

  return {
    ...state,
    reload: () => setNonce((n) => n + 1),
    setData: (data: T) => setState((s) => ({ ...s, data })),
  };
}
