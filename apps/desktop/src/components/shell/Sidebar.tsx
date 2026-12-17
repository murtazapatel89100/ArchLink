import { useLocation, useNavigate } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import {
  BarChart3,
  Check,
  ChevronUp,
  KeyRound,
  Link2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  PlusCircle,
  Settings,
  Users,
} from "@/components/icons";
import { ArchLogoTile, IconButton, Tooltip } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

export type NavRoute =
  | "links"
  | "create"
  | "link-detail"
  | "analytics"
  | "tokens"
  | "users"
  | "settings";

interface NavItem {
  id: Exclude<NavRoute, "link-detail">;
  path: string;
  label: string;
  icon: () => JSX.Element;
  badge?: () => number;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "links",
    path: "/links",
    label: "Links",
    icon: () => <Link2 size={18} strokeWidth={1.5} />,
    badge: () => state.links.length,
  },
  {
    id: "create",
    path: "/new",
    label: "Create",
    icon: () => <PlusCircle size={18} strokeWidth={1.5} />,
  },
  {
    id: "analytics",
    path: "/analytics",
    label: "Analytics",
    icon: () => <BarChart3 size={18} strokeWidth={1.5} />,
  },
  {
    id: "tokens",
    path: "/tokens",
    label: "Tokens",
    icon: () => <KeyRound size={18} strokeWidth={1.5} />,
  },
  {
    id: "users",
    path: "/users",
    label: "Users",
    icon: () => <Users size={18} strokeWidth={1.5} />,
    adminOnly: true,
  },
  {
    id: "settings",
    path: "/settings",
    label: "Settings",
    icon: () => <Settings size={18} strokeWidth={1.5} />,
  },
];

/** Maps the current pathname to a nav route; `/links/:code` is link-detail. */
export function routeFromPath(pathname: string): NavRoute {
  if (pathname.startsWith("/links/")) return "link-detail";
  if (pathname.startsWith("/new")) return "create";
  const match = NAV_ITEMS.find((item) => pathname.startsWith(item.path));
  return match?.id ?? "links";
}

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [profileMenuOpen, setProfileMenuOpen] = createSignal(false);

  const collapsed = () => state.sidebarCollapsed;
  const activeRoute = () => routeFromPath(location.pathname);
  const visibleItems = () => NAV_ITEMS.filter((item) => !item.adminOnly || state.isAdmin);

  const initials = () =>
    activeProfile()
      .name.split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const selectProfile = async (id: string) => {
    try {
      const found = await actions.selectProfileAsync(id);
      if (found) pushToast(`Switched to ${found.name} (${found.host})`, "info");
      if (!state.signedIn) navigate("/login");
    } catch (err) {
      pushToast(errorMessage(err), "error");
    }
  };

  const navButton = (item: NavItem) => {
    const isActive = () =>
      activeRoute() === item.id || (item.id === "links" && activeRoute() === "link-detail");
    return (
      <button
        type="button"
        aria-label={collapsed() ? item.label : undefined}
        aria-current={(isActive() ? "page" : undefined) ? "true" : "false"}
        onClick={() => navigate(item.path)}
        class={cn(
          "relative flex w-full items-center rounded-[8px] px-3 py-2 text-[14px] transition-colors duration-150 cursor-pointer",
          collapsed() ? "justify-center px-0" : "gap-3",
          isActive()
            ? "bg-app-surface-secondary text-text-primary font-medium"
            : "text-text-secondary hover:bg-app-surface-secondary/60 hover:text-text-primary",
        )}
      >
        <Show when={isActive()}>
          <span
            aria-hidden="true"
            class="absolute left-0 top-1/2 -translate-y-1/2 h-[16px] w-[4px] rounded-r-full bg-accent"
          />
        </Show>
        <span class={isActive() ? "text-accent shrink-0" : "shrink-0"}>{item.icon()}</span>
        <Show when={!collapsed()}>
          <span class="flex-1 text-left truncate">{item.label}</span>
          <Show when={item.badge}>
            {(badge) => (
              <span class="font-mono text-[11px] text-text-secondary tabular-nums">
                {badge()()}
              </span>
            )}
          </Show>
        </Show>
      </button>
    );
  };

  return (
    <aside
      style={{ width: collapsed() ? "64px" : "256px" }}
      class="relative flex h-full shrink-0 flex-col border-r border-app-border bg-app-surface transition-[width] duration-300 ease-in-out select-none"
    >
      <div class="flex h-[56px] items-center justify-between border-b border-app-border px-3.5">
        <Show
          when={!collapsed()}
          fallback={
            <div class="mx-auto">
              <IconButton
                label="Expand sidebar"
                tooltipSide="right"
                onClick={() => actions.toggleSidebar()}
              >
                <PanelLeftOpen size={18} strokeWidth={1.5} />
              </IconButton>
            </div>
          }
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <ArchLogoTile size={24} radius={6} />
            <span class="text-[18px] font-semibold tracking-tight text-text-primary truncate">
              ArchLink
            </span>
          </div>
          <IconButton
            label="Collapse sidebar"
            tooltipSide="bottom"
            size="sm"
            onClick={() => actions.toggleSidebar()}
          >
            <PanelLeftClose size={17} strokeWidth={1.5} />
          </IconButton>
        </Show>
      </div>

      <nav class="flex-1 space-y-1 p-2.5 overflow-y-auto" aria-label="Primary">
        <For each={visibleItems()}>
          {(item) => (
            <Show when={collapsed()} fallback={navButton(item)}>
              <div class="flex justify-center">
                <Tooltip label={item.label} side="right">
                  {navButton(item)}
                </Tooltip>
              </div>
            </Show>
          )}
        </For>
      </nav>

      <div class="relative border-t border-app-border p-2.5">
        <Show when={profileMenuOpen()}>
          <button
            type="button"
            aria-label="Close profile menu"
            tabindex={-1}
            class="fixed inset-0 z-30 cursor-default"
            onClick={() => setProfileMenuOpen(false)}
          />
          <div
            role="menu"
            class="absolute bottom-full left-2.5 mb-2 z-40 w-[236px] rounded-[12px] border border-app-border bg-app-surface p-1.5 shadow-2xl animate-in"
          >
            <div class="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
              Server profiles
            </div>
            <For each={state.profiles}>
              {(prof) => {
                const selected = () => prof.id === activeProfile().id;
                return (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      selectProfile(prof.id);
                      setProfileMenuOpen(false);
                    }}
                    class={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left transition-colors cursor-pointer",
                      selected()
                        ? "bg-accent/10 text-text-primary"
                        : "hover:bg-app-surface-secondary text-text-primary",
                    )}
                  >
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 text-[13px] font-medium truncate">
                        <span
                          class={cn(
                            "h-1.5 w-1.5 rounded-full shrink-0",
                            prof.healthy ? "bg-success" : "bg-warning",
                          )}
                        />
                        <span class="truncate">{prof.name}</span>
                      </div>
                      <div class="font-mono text-[11px] text-text-secondary truncate">
                        {prof.host}
                      </div>
                    </div>
                    <Show when={selected()}>
                      <Check size={14} strokeWidth={2} class="text-accent shrink-0" />
                    </Show>
                  </button>
                );
              }}
            </For>
            <div class="my-1 border-t border-app-border" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                navigate("/settings");
              }}
              class="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              <Plus size={15} strokeWidth={1.5} />
              <span>Add server…</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                actions
                  .signOutAsync()
                  .catch((err) => pushToast(errorMessage(err), "error"))
                  .finally(() => navigate("/login"));
              }}
              class="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-error hover:bg-error/10 transition-colors cursor-pointer"
            >
              <LogOut size={15} strokeWidth={1.5} />
              <span>Sign out</span>
            </button>
          </div>
        </Show>

        <button
          type="button"
          onClick={() => setProfileMenuOpen((v) => !v)}
          aria-label="Switch server profile"
          aria-expanded={profileMenuOpen() ? "true" : "false"}
          class={cn(
            "flex w-full items-center rounded-[8px] p-1.5 hover:bg-app-surface-secondary transition-colors cursor-pointer",
            collapsed() ? "justify-center" : "gap-2.5",
          )}
        >
          <span class="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-surface-secondary border border-app-border font-mono text-[11px] font-semibold text-accent">
            {initials()}
            <span
              class={cn(
                "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-app-surface",
                activeProfile().healthy ? "bg-success" : "bg-warning",
              )}
            />
          </span>
          <Show when={!collapsed()}>
            <div class="flex-1 min-w-0 text-left">
              <div class="text-[13px] font-medium text-text-primary truncate leading-tight">
                {activeProfile().name}
              </div>
              <div class="font-mono text-[11px] text-text-secondary truncate leading-tight mt-0.5">
                {activeProfile().host}
              </div>
            </div>
            <ChevronUp
              size={15}
              strokeWidth={1.5}
              class={cn(
                "text-text-secondary transition-transform duration-150",
                profileMenuOpen() && "rotate-180",
              )}
            />
          </Show>
        </button>
      </div>
    </aside>
  );
}
