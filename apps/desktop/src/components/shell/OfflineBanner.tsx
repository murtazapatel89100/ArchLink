import { Show } from "solid-js";
import { RefreshCw, WifiOff } from "@/components/icons";
import { actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

export function OfflineBanner() {
  return (
    <Show when={state.offline}>
      <div
        role="alert"
        class="flex flex-wrap items-center justify-between gap-2 border-b border-error/30 bg-error/12 px-4 py-2 text-[12px] text-text-primary"
      >
        <div class="flex items-center gap-2">
          <WifiOff size={14} class="text-error shrink-0" />
          <span>
            Server <strong class="font-mono">{activeProfile().host}</strong> unreachable — working
            offline from cache.
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            actions.setOffline(false);
            pushToast(`Reconnected to ${activeProfile().host}`, "success");
          }}
          class="inline-flex items-center gap-1 rounded-[6px] border border-app-border bg-app-surface px-2 py-0.5 text-[11px] font-medium hover:border-accent cursor-pointer"
        >
          <RefreshCw size={11} />
          Retry
        </button>
      </div>
    </Show>
  );
}
