"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny external store persisted to localStorage. Used for the mocked data: there is no API yet, so
 * whatever you create in the browser survives a reload on that device.
 */
export function createPersistedStore<T>(key: string, initial: T) {
  let state = initial;
  let hydrated = false;
  const listeners = new Set<() => void>();

  const hydrate = () => {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) state = JSON.parse(raw) as T;
    } catch {
      // Private mode / blocked storage: keep the in-memory default.
    }
  };

  const set = (next: T | ((prev: T) => T)) => {
    hydrate();
    state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore quota / blocked storage.
    }
    for (const l of listeners) l();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const getSnapshot = () => {
    hydrate();
    return state;
  };

  return { get: getSnapshot, set, subscribe, initial };
}

export type PersistedStore<T> = ReturnType<typeof createPersistedStore<T>>;

/** Subscribe to a persisted store. Server render and first client render use the initial value. */
export function usePersistedStore<T>(store: PersistedStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}
