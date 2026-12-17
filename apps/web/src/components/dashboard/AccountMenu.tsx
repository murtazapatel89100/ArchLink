"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, LogOut, Settings } from "@/components/icons";
import { signOut } from "@/lib/auth";
import { resetClientData, useProfile } from "@/lib/client-data";
import { cn } from "@/lib/cn";

const ITEM_CLASS =
  "flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer";

export function AccountMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const user = useProfile().data;

  // Close on outside click and Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-1.5 rounded-[8px] p-1 hover:bg-app-surface-secondary transition-colors cursor-pointer"
      >
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary font-mono text-[11px] font-semibold text-accent">
          {user?.avatarUrl ? (
            // biome-ignore lint/performance/noImgElement: tiny remote avatar, no optimisation needed
            <img
              src={user.avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            (user?.initials ?? "")
          )}
        </span>
        <ChevronDown
          size={14}
          strokeWidth={1.5}
          className={cn(
            "hidden sm:block text-text-secondary transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-[10px] border border-app-border bg-app-surface p-1.5 shadow-2xl animate-in"
        >
          <div className="px-2.5 py-2">
            <div className="text-[13px] font-medium text-text-primary truncate">
              {user?.name ?? "…"}
            </div>
            <div className="font-mono text-[11px] text-text-secondary truncate">
              {user?.email}
            </div>
          </div>
          <div className="my-1 h-px bg-app-border" />
          <Link
            href="/dashboard/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn(
              ITEM_CLASS,
              "text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary",
            )}
          >
            <Settings size={15} strokeWidth={1.5} />
            Settings
          </Link>
          <Link
            href="/docs"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn(
              ITEM_CLASS,
              "text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary",
            )}
          >
            <BookOpen size={15} strokeWidth={1.5} />
            Docs
          </Link>
          <div className="my-1 h-px bg-app-border" />
          <form action={signOut} onSubmit={resetClientData}>
            <button
              type="submit"
              role="menuitem"
              className={cn(ITEM_CLASS, "text-error hover:bg-error/10")}
            >
              <LogOut size={15} strokeWidth={1.5} />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
