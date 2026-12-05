"use client";

import { AlertCircle, CheckCircle2, Info, X } from "@/components/icons";
import { dismissToast, useToasts } from "@/lib/toast";

export function ToastViewport() {
  const toasts = useToasts();
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-[360px] flex-col gap-2 px-4 pointer-events-none sm:px-0"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center justify-between gap-2.5 rounded-[10px] border border-app-border bg-app-surface px-3.5 py-2.5 text-[13px] text-text-primary shadow-2xl animate-in"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {t.type === "success" && (
              <CheckCircle2 size={16} className="shrink-0 text-success" />
            )}
            {t.type === "error" && (
              <AlertCircle size={16} className="shrink-0 text-error" />
            )}
            {t.type === "info" && (
              <Info size={16} className="shrink-0 text-accent" />
            )}
            <span className="truncate">{t.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(t.id)}
            className="cursor-pointer text-text-secondary hover:text-text-primary"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
