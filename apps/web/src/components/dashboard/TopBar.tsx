"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus, Search } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buttonClasses, IconButton, Kbd } from "@/components/ui";
import { AccountMenu } from "./AccountMenu";

const PAGES_WITH_CREATE = new Set(["/dashboard", "/dashboard/new"]);

export function TopBar({
  onOpenMenu,
  onOpenPalette,
}: {
  onOpenMenu: () => void;
  onOpenPalette: () => void;
}) {
  const pathname = usePathname();
  return (
    <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-app-border bg-app-surface px-3 sm:px-4">
      <div className="md:hidden">
        <IconButton label="Open menu" tooltipSide="bottom" onClick={onOpenMenu}>
          <Menu size={18} strokeWidth={1.5} />
        </IconButton>
      </div>

      <button
        type="button"
        onClick={onOpenPalette}
        className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-app-border bg-app-bg px-2.5 text-[13px] text-text-secondary hover:border-[var(--card-hover-border)] hover:text-text-primary transition-colors cursor-pointer sm:max-w-[320px]"
      >
        <Search size={14} strokeWidth={1.5} className="shrink-0" />
        <span className="truncate">Search links & commands…</span>
        <Kbd className="ml-auto hidden sm:inline-flex">Ctrl K</Kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        {/* The Links and Create pages have their own create action. */}
        {!PAGES_WITH_CREATE.has(pathname) && (
          <Link
            href="/dashboard/new"
            className={buttonClasses("primary", "sm")}
          >
            <Plus size={14} strokeWidth={2.2} />
            <span className="hidden sm:inline">New link</span>
            <span className="sr-only sm:hidden">New link</span>
          </Link>
        )}
        <ThemeToggle compact />
        <AccountMenu />
      </div>
    </header>
  );
}
