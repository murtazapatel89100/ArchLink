import { useNavigate } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { Portal } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import {
  ArrowRight,
  BarChart3,
  ClipboardPaste,
  KeyRound,
  Layers,
  Link2,
  PlusCircle,
  Search,
} from "@/components/icons";
import { Kbd } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ShortLinkItem } from "@/lib/mock-data";
import { activeProfile, state } from "@/lib/store";

// Placeholder until clipboard access goes through tauri-plugin-clipboard-manager.
const DEMO_CLIPBOARD_URL = "https://github.com/murtazapatel89100/ArchCalc/releases";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onCreateLink: (initialUrl?: string) => void;
}

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  icon: () => JSX.Element;
  run: () => void;
}

type Entry = { kind: "action"; item: PaletteAction } | { kind: "link"; item: ShortLinkItem };

export function CommandPalette(props: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = createSignal("");
  const [activeIndex, setActiveIndex] = createSignal(0);

  // Reset the search each time the palette opens.
  createEffect(
    () => props.open,
    (open) => {
      if (!open) return;
      setQuery("");
      setActiveIndex(0);
    },
  );

  const paletteActions: PaletteAction[] = [
    {
      id: "act-shorten",
      label: "Shorten URL",
      hint: "N",
      icon: () => <PlusCircle size={16} strokeWidth={1.5} class="text-accent" />,
      run: () => props.onCreateLink(""),
    },
    {
      id: "act-clip",
      label: "Shorten clipboard",
      hint: "Ctrl+Shift+L",
      icon: () => <ClipboardPaste size={16} strokeWidth={1.5} class="text-accent" />,
      run: () => props.onCreateLink(DEMO_CLIPBOARD_URL),
    },
    {
      id: "act-token",
      label: "Create token",
      hint: "T",
      icon: () => <KeyRound size={16} strokeWidth={1.5} class="text-text-secondary" />,
      run: () => navigate("/tokens"),
    },
    {
      id: "act-analytics",
      label: "View global analytics",
      hint: "G A",
      icon: () => <BarChart3 size={16} strokeWidth={1.5} class="text-text-secondary" />,
      run: () => navigate("/analytics"),
    },
    {
      id: "act-tray",
      label: "Open Quick Shorten tray popover",
      hint: "Tray",
      icon: () => <Layers size={16} strokeWidth={1.5} class="text-text-secondary" />,
      run: () => navigate("/tray"),
    },
  ];

  const q = () => query().trim().toLowerCase();
  const filteredActions = createMemo(() =>
    paletteActions.filter((a) => !q() || a.label.toLowerCase().includes(q())),
  );
  const filteredLinks = createMemo(() =>
    state.links
      .filter(
        (l) =>
          !q() || l.code.toLowerCase().includes(q()) || l.targetUrl.toLowerCase().includes(q()),
      )
      .slice(0, 5),
  );
  const flatList = createMemo<Entry[]>(() => [
    ...filteredActions().map((item) => ({ kind: "action" as const, item })),
    ...filteredLinks().map((item) => ({ kind: "link" as const, item })),
  ]);

  // Jump back to the first result whenever the query changes.
  createEffect(
    q,
    () => {
      setActiveIndex(0);
    },
    { defer: true },
  );

  const runEntry = (entry: Entry) => {
    props.onClose();
    if (entry.kind === "action") entry.item.run();
    else navigate(`/links/${entry.item.code}`);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const len = flatList().length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (len ? (prev + 1) % len : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (len ? (prev - 1 + len) % len : 0));
    } else if (e.key === "Enter") {
      const entry = flatList()[activeIndex()];
      if (entry) {
        e.preventDefault();
        runEntry(entry);
      }
    } else if (e.key === "Escape") {
      props.onClose();
    }
  };

  const rowClass = (selected: boolean) =>
    cn(
      "flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 transition-colors cursor-pointer",
      selected
        ? "bg-accent/10 text-text-primary"
        : "text-text-primary hover:bg-app-surface-secondary",
    );

  return (
    <Show when={props.open}>
      <Portal>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click-to-dismiss; Esc handled in the dialog */}
        <div
          role="presentation"
          class="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-[4px]"
          onClick={() => props.onClose()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            tabindex={-1}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            class="w-full max-w-[560px] rounded-[12px] border border-app-border bg-app-surface shadow-2xl overflow-hidden animate-in"
          >
            <div class="flex items-center gap-3 border-b border-app-border px-4 py-3">
              <Search size={17} strokeWidth={1.5} class="text-text-secondary shrink-0" />
              <input
                ref={(el) => queueMicrotask(() => el.focus())}
                value={query()}
                onInput={(e) => setQuery(e.currentTarget.value)}
                placeholder="Type a command or search short codes, URLs…"
                aria-label="Search commands and links"
                class="flex-1 bg-transparent text-[14px] text-text-primary placeholder:text-text-secondary focus:outline-none"
              />
              <Kbd>Esc</Kbd>
            </div>

            <div class="max-h-[360px] overflow-y-auto p-2">
              <Show when={flatList().length === 0}>
                <div class="py-10 text-center text-[13px] text-text-secondary">
                  No matching commands or links for “{query()}”
                </div>
              </Show>

              <Show when={filteredActions().length > 0}>
                <div class="mb-2">
                  <div class="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                    Actions
                  </div>
                  <For each={filteredActions()}>
                    {(act, i) => (
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(i())}
                        onClick={() => runEntry({ kind: "action", item: act })}
                        class={cn(rowClass(i() === activeIndex()), "text-[14px]")}
                      >
                        <div class="flex items-center gap-2.5">
                          {act.icon()}
                          <span>{act.label}</span>
                        </div>
                        <Kbd>{act.hint}</Kbd>
                      </button>
                    )}
                  </For>
                </div>
              </Show>

              <Show when={filteredLinks().length > 0}>
                <div>
                  <div class="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                    Links
                  </div>
                  <For each={filteredLinks()}>
                    {(lnk, i) => {
                      const idx = () => filteredActions().length + i();
                      return (
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx())}
                          onClick={() => runEntry({ kind: "link", item: lnk })}
                          class={cn(rowClass(idx() === activeIndex()), "text-left")}
                        >
                          <div class="flex items-center gap-2.5 min-w-0">
                            <Link2 size={15} strokeWidth={1.5} class="text-accent shrink-0" />
                            <span class="font-mono text-[13px] font-medium text-accent shrink-0">
                              {activeProfile().host}/{lnk.code}
                            </span>
                            <ArrowRight size={12} class="text-text-secondary shrink-0" />
                            <span class="font-mono text-[12px] text-text-secondary truncate">
                              {lnk.targetUrl}
                            </span>
                          </div>
                          <span class="font-mono text-[11px] text-text-secondary tabular-nums shrink-0">
                            {lnk.clicks.toLocaleString()}
                          </span>
                        </button>
                      );
                    }}
                  </For>
                </div>
              </Show>
            </div>

            <div class="flex items-center justify-between border-t border-app-border bg-app-bg/50 px-4 py-2 text-[11px] text-text-secondary">
              <div class="flex items-center gap-3">
                <span class="inline-flex items-center gap-1">
                  <Kbd>↑</Kbd>
                  <Kbd>↓</Kbd> Navigate
                </span>
                <span class="inline-flex items-center gap-1">
                  <Kbd>↵</Kbd> Open
                </span>
              </div>
              <span class="font-mono">{activeProfile().host}</span>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
