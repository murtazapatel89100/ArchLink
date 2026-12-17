"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  KeyRound,
  Link2,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  X,
} from "@/components/icons";
import { ArchLogoTile, IconButton, Tooltip } from "@/components/ui";
import { useLinks } from "@/lib/client-data";
import { cn } from "@/lib/cn";
import { createPersistedStore, usePersistedStore } from "@/lib/persisted-store";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Exact match only (so /dashboard doesn't light up on every dashboard page). */
  exact?: boolean;
  showCount?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Links",
    icon: <Link2 size={18} strokeWidth={1.5} />,
    exact: true,
    showCount: true,
  },
  {
    href: "/dashboard/new",
    label: "Create",
    icon: <PlusCircle size={18} strokeWidth={1.5} />,
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: <BarChart3 size={18} strokeWidth={1.5} />,
  },
  {
    href: "/dashboard/tokens",
    label: "API tokens",
    icon: <KeyRound size={18} strokeWidth={1.5} />,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: <Settings size={18} strokeWidth={1.5} />,
  },
];

const collapsedStore = createPersistedStore<boolean>(
  "archlink:sidebar-collapsed",
  false,
);

function isActive(item: NavItem, pathname: string) {
  // Link detail pages belong to "Links".
  if (item.href === "/dashboard")
    return (
      pathname === "/dashboard" || pathname.startsWith("/dashboard/links/")
    );
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

export interface SidebarProps {
  /** Off-canvas drawer variant (below md): never collapsed, shows a close button. */
  drawer?: boolean;
  onClose?: () => void;
}

export function Sidebar({ drawer, onClose }: SidebarProps) {
  const pathname = usePathname();
  const links = useLinks();
  const storedCollapsed = usePersistedStore(collapsedStore);
  const collapsed = !drawer && storedCollapsed;
  const toggle = () => collapsedStore.set((v) => !v);

  const navLink = (item: NavItem) => {
    const active = isActive(item, pathname);
    return (
      <Link
        href={item.href}
        onClick={onClose}
        aria-label={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex w-full items-center rounded-[8px] px-3 py-2 text-[14px] transition-colors duration-150",
          collapsed ? "justify-center px-0" : "gap-3",
          active
            ? "bg-app-surface-secondary text-text-primary font-medium"
            : "text-text-secondary hover:bg-app-surface-secondary/60 hover:text-text-primary",
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 h-[16px] w-[4px] rounded-r-full bg-accent"
          />
        )}
        <span className={active ? "text-accent shrink-0" : "shrink-0"}>
          {item.icon}
        </span>
        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {item.showCount && (
              <span className="font-mono text-[11px] text-text-secondary tabular-nums">
                {links.data?.length ?? "–"}
              </span>
            )}
          </>
        )}
      </Link>
    );
  };

  return (
    <aside
      style={drawer ? undefined : { width: collapsed ? "64px" : "256px" }}
      className={cn(
        "relative flex h-full shrink-0 flex-col border-r border-app-border bg-app-surface select-none",
        drawer
          ? "w-[272px] max-w-[85vw]"
          : "transition-[width] duration-300 ease-in-out",
      )}
    >
      <div className="flex h-[56px] items-center justify-between border-b border-app-border px-3.5">
        {collapsed ? (
          <div className="mx-auto">
            <IconButton
              label="Expand sidebar"
              tooltipSide="right"
              onClick={toggle}
            >
              <PanelLeftOpen size={18} strokeWidth={1.5} />
            </IconButton>
          </div>
        ) : (
          <>
            <Link
              href="/"
              className="flex items-center gap-2.5 min-w-0"
              onClick={onClose}
            >
              <ArchLogoTile size={24} radius={6} />
              <span className="text-[18px] font-semibold tracking-tight text-text-primary truncate">
                ArchLink
              </span>
            </Link>
            {drawer ? (
              <IconButton
                label="Close menu"
                tooltipSide="bottom"
                size="sm"
                onClick={onClose}
              >
                <X size={17} strokeWidth={1.5} />
              </IconButton>
            ) : (
              <IconButton
                label="Collapse sidebar"
                tooltipSide="bottom"
                size="sm"
                onClick={toggle}
              >
                <PanelLeftClose size={17} strokeWidth={1.5} />
              </IconButton>
            )}
          </>
        )}
      </div>

      <nav
        className="flex-1 space-y-1 p-2.5 overflow-y-auto"
        aria-label="Primary"
      >
        {NAV_ITEMS.map((item) =>
          collapsed ? (
            <div key={item.href} className="flex justify-center">
              <Tooltip label={item.label} side="right">
                {navLink(item)}
              </Tooltip>
            </div>
          ) : (
            <div key={item.href}>{navLink(item)}</div>
          ),
        )}
      </nav>

      <div className="border-t border-app-border p-2.5 space-y-2">
        {collapsed ? (
          <div className="flex justify-center">
            <Tooltip label="Docs" side="right">
              <Link
                href="/docs"
                aria-label="Docs"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors"
              >
                <BookOpen size={18} strokeWidth={1.5} />
              </Link>
            </Tooltip>
          </div>
        ) : (
          <>
            <Link
              href="/docs"
              onClick={onClose}
              className="flex items-center gap-3 rounded-[8px] px-3 py-2 text-[14px] text-text-secondary hover:bg-app-surface-secondary/60 hover:text-text-primary transition-colors"
            >
              <BookOpen size={18} strokeWidth={1.5} />
              <span>Docs</span>
            </Link>
            <p className="px-3 text-[11px] text-text-secondary">
              Free account ·{" "}
              <span className="text-accent">unlimited links</span>
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
