import { Minus, Copy as RestoreIcon, Search, Square, X } from "lucide-solid";
import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { ArchLogoTile } from "@/components/ui";
import {
  closeWindow,
  isWindowMaximized,
  minimizeWindow,
  onWindowResized,
  toggleMaximizeWindow,
} from "@/lib/window";

export interface TitleBarProps {
  onOpenCommandPalette: () => void;
}

export function TitleBar(props: TitleBarProps) {
  const [maximized, setMaximized] = createSignal(false);

  const syncMaximized = async () => setMaximized(await isWindowMaximized());

  onMount(() => {
    void syncMaximized();
    const stop = onWindowResized(() => void syncMaximized());
    onCleanup(stop);
  });

  const toggleMaximize = async () => {
    await toggleMaximizeWindow();
    await syncMaximized();
  };

  return (
    // Tauri's drag region also handles double-click to maximize/restore natively.
    <header
      data-tauri-drag-region
      class="flex h-[36px] w-full shrink-0 items-center justify-between border-b border-app-border bg-app-surface select-none pl-3"
    >
      <div data-tauri-drag-region class="flex items-center gap-2">
        <ArchLogoTile size={16} radius={4} />
        <span
          data-tauri-drag-region
          class="text-[12px] font-medium text-text-secondary tracking-tight"
        >
          ArchLink
        </span>
      </div>

      <button
        type="button"
        onClick={() => props.onOpenCommandPalette()}
        class="hidden sm:inline-flex items-center gap-2 rounded-[6px] border border-app-border bg-app-bg/60 px-2.5 py-0.5 text-[11px] text-text-secondary hover:text-text-primary hover:border-[var(--card-hover-border)] transition-colors cursor-pointer"
      >
        <Search size={11} strokeWidth={1.5} />
        <span>Command menu</span>
        <kbd class="font-mono text-[10px] text-text-secondary/80 ml-1">Ctrl K</kbd>
      </button>

      <div class="flex h-full items-center">
        <button
          type="button"
          aria-label="Minimize window"
          title="Minimize"
          onClick={() => void minimizeWindow()}
          class="inline-flex h-full w-[44px] items-center justify-center text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
        >
          <Minus size={14} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={maximized() ? "Restore window" : "Maximize window"}
          title={maximized() ? "Restore" : "Maximize"}
          onClick={() => void toggleMaximize()}
          class="inline-flex h-full w-[44px] items-center justify-center text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
        >
          <Show when={maximized()} fallback={<Square size={12} strokeWidth={1.5} />}>
            <RestoreIcon size={12} strokeWidth={1.5} />
          </Show>
        </button>
        <button
          type="button"
          aria-label="Close window"
          title="Close"
          onClick={() => void closeWindow()}
          class="inline-flex h-full w-[44px] items-center justify-center text-text-secondary hover:bg-error hover:text-white transition-colors cursor-pointer"
        >
          <X size={15} strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
