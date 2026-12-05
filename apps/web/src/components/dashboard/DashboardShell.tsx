"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { ToastViewport } from "@/components/ToastViewport";
import { CommandPalette } from "./CommandPalette";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

const isTypingTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  const tag = el?.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    Boolean(el?.isContentEditable)
  );
};

/** Client shell: sidebar (drawer below md), top bar, ⌘K palette, toasts and keyboard shortcuts. */
export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the drawer whenever the route changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run on navigation only
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Global shortcuts: Ctrl/Cmd+K toggles the palette, N opens "New link" when not typing.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && key === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (
        !mod &&
        !e.altKey &&
        !e.shiftKey &&
        key === "n" &&
        !isTypingTarget(e.target)
      ) {
        e.preventDefault();
        router.push("/dashboard/new");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-app-bg text-text-primary">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-default"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative h-full animate-in">
            <Sidebar drawer onClose={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMenu={() => setDrawerOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>

      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
      <ToastViewport />
    </div>
  );
}
