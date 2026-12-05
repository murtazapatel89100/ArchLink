"use client";

import { useSyncExternalStore } from "react";

export type ToastType = "success" | "error" | "info";
export interface ToastMessage {
  id: string;
  text: string;
  type: ToastType;
}

const TOAST_TTL_MS = 3600;
const MAX_VISIBLE = 3;
const EMPTY: ToastMessage[] = [];

let toasts: ToastMessage[] = EMPTY;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

export function dismissToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function pushToast(text: string, type: ToastType = "info") {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  toasts = [...toasts.slice(-(MAX_VISIBLE - 1)), { id, text, type }];
  emit();
  setTimeout(() => dismissToast(id), TOAST_TTL_MS);
}

export function useToasts() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
    () => EMPTY,
  );
}
