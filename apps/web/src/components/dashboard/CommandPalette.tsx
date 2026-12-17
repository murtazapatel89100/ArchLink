"use client";

import { useRouter } from "next/navigation";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  KeyRound,
  Link2,
  PlusCircle,
  Search,
  Settings,
} from "@/components/icons";
import { Kbd } from "@/components/ui";
import { useLinks } from "@/lib/client-data";
import { cn } from "@/lib/cn";
import type { ShortLinkItem } from "@/lib/view";

interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  href: string;
}

type Entry =
  | { kind: "action"; item: PaletteAction }
  | { kind: "link"; item: ShortLinkItem };

const ACTIONS: PaletteAction[] = [
  {
    id: "act-new",
    label: "New link",
    hint: "N",
    icon: <PlusCircle size={16} strokeWidth={1.5} className="text-accent" />,
    href: "/dashboard/new",
  },
  {
    id: "act-analytics",
    label: "View analytics",
    icon: (
      <BarChart3 size={16} strokeWidth={1.5} className="text-text-secondary" />
    ),
    href: "/dashboard/analytics",
  },
  {
    id: "act-tokens",
    label: "API tokens",
    icon: (
      <KeyRound size={16} strokeWidth={1.5} className="text-text-secondary" />
    ),
    href: "/dashboard/tokens",
  },
  {
    id: "act-settings",
    label: "Settings",
    icon: (
      <Settings size={16} strokeWidth={1.5} className="text-text-secondary" />
    ),
    href: "/dashboard/settings",
  },
  {
    id: "act-docs",
    label: "Read the docs",
    icon: (
      <BookOpen size={16} strokeWidth={1.5} className="text-text-secondary" />
    ),
    href: "/docs",
  },
];

/** ⌘K palette. Render it only while open so its search state starts fresh each time. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const links = useLinks().data ?? [];
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const q = query.trim().toLowerCase();
  const filteredActions = ACTIONS.filter(
    (a) => !q || a.label.toLowerCase().includes(q),
  );
  const filteredLinks = links
    .filter(
      (l) =>
        !q ||
        l.code.toLowerCase().includes(q) ||
        l.targetUrl.toLowerCase().includes(q),
    )
    .slice(0, 5);
  const flatList: Entry[] = [
    ...filteredActions.map((item) => ({ kind: "action" as const, item })),
    ...filteredLinks.map((item) => ({ kind: "link" as const, item })),
  ];

  const runEntry = (entry: Entry) => {
    onClose();
    router.push(
      entry.kind === "action"
        ? entry.item.href
        : `/dashboard/links/${entry.item.code}`,
    );
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const len = flatList.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (len ? (prev + 1) % len : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (len ? (prev - 1 + len) % len : 0));
    } else if (e.key === "Enter") {
      const entry = flatList[activeIndex];
      if (entry) {
        e.preventDefault();
        runEntry(entry);
      }
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  const rowClass = (selected: boolean) =>
    cn(
      "flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 transition-colors cursor-pointer",
      selected
        ? "bg-accent/10 text-text-primary"
        : "text-text-primary hover:bg-app-surface-secondary",
    );

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click-to-dismiss; Esc handled in the dialog
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-[560px] rounded-[12px] border border-app-border bg-app-surface shadow-2xl overflow-hidden animate-in"
      >
        <div className="flex items-center gap-3 border-b border-app-border px-4 py-3">
          <Search
            size={17}
            strokeWidth={1.5}
            className="text-text-secondary shrink-0"
          />
          <input
            // biome-ignore lint/a11y/noAutofocus: the palette exists to be typed into
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.currentTarget.value);
              setActiveIndex(0);
            }}
            placeholder="Type a command or search short codes, URLs…"
            aria-label="Search commands and links"
            className="flex-1 min-w-0 bg-transparent text-[14px] text-text-primary placeholder:text-text-secondary focus:outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {flatList.length === 0 && (
            <div className="py-10 text-center text-[13px] text-text-secondary">
              No matching commands or links for “{query}”
            </div>
          )}

          {filteredActions.length > 0 && (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                Actions
              </div>
              {filteredActions.map((act, i) => (
                <button
                  key={act.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => runEntry({ kind: "action", item: act })}
                  className={cn(rowClass(i === activeIndex), "text-[14px]")}
                >
                  <div className="flex items-center gap-2.5">
                    {act.icon}
                    <span>{act.label}</span>
                  </div>
                  {act.hint && <Kbd>{act.hint}</Kbd>}
                </button>
              ))}
            </div>
          )}

          {filteredLinks.length > 0 && (
            <div>
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                Links
              </div>
              {filteredLinks.map((lnk, i) => {
                const idx = filteredActions.length + i;
                return (
                  <button
                    key={lnk.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runEntry({ kind: "link", item: lnk })}
                    className={cn(rowClass(idx === activeIndex), "text-left")}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Link2
                        size={15}
                        strokeWidth={1.5}
                        className="text-accent shrink-0"
                      />
                      <span className="font-mono text-[13px] font-medium text-accent shrink-0">
                        {lnk.shortDisplay}
                      </span>
                      <ArrowRight
                        size={12}
                        className="text-text-secondary shrink-0"
                      />
                      <span className="font-mono text-[12px] text-text-secondary truncate">
                        {lnk.targetUrl}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-text-secondary tabular-nums shrink-0">
                      {lnk.clicks.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-app-border bg-app-bg/50 px-4 py-2 text-[11px] text-text-secondary">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>↵</Kbd> Open
            </span>
          </div>
          <span className="font-mono">
            {links[0]?.shortDisplay.split("/")[0]}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
