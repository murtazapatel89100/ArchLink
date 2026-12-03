import { For, Match, Show, Switch } from "solid-js";
import { AlertCircle, CheckCircle2, Info, X } from "@/components/icons";
import { dismissToast, toasts } from "@/lib/toast";

export function ToastViewport() {
  return (
    <Show when={toasts().length > 0}>
      <div
        aria-live="polite"
        class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-[360px] pointer-events-none px-4 sm:px-0"
      >
        <For each={toasts()}>
          {(t) => (
            <div class="pointer-events-auto flex items-center justify-between gap-2.5 rounded-[10px] border border-app-border bg-app-surface px-3.5 py-2.5 text-[13px] text-text-primary shadow-2xl animate-in">
              <div class="flex items-center gap-2.5 min-w-0">
                <Switch>
                  <Match when={t.type === "success"}>
                    <CheckCircle2 size={16} class="text-success shrink-0" />
                  </Match>
                  <Match when={t.type === "error"}>
                    <AlertCircle size={16} class="text-error shrink-0" />
                  </Match>
                  <Match when={t.type === "info"}>
                    <Info size={16} class="text-accent shrink-0" />
                  </Match>
                </Switch>
                <span class="truncate">{t.text}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                class="text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </For>
      </div>
    </Show>
  );
}
