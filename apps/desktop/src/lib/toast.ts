import { createSignal } from "solid-js";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  text: string;
  type: ToastType;
}

const TOAST_TTL_MS = 3600;
const MAX_VISIBLE = 3;

const [toasts, setToasts] = createSignal<ToastMessage[]>([]);

export { toasts };

export function dismissToast(id: string) {
  setToasts((prev) => prev.filter((t) => t.id !== id));
}

export function pushToast(text: string, type: ToastType = "info") {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  setToasts((prev) => [...prev.slice(-(MAX_VISIBLE - 1)), { id, text, type }]);
  setTimeout(() => dismissToast(id), TOAST_TTL_MS);
}
