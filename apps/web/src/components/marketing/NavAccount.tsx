"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LayoutDashboard, LogOut } from "@/components/icons";
import { buttonClasses } from "@/components/ui";
import { signOut } from "@/lib/auth";
import { resetClientData } from "@/lib/client-data";
import { cn } from "@/lib/cn";

export interface NavUser {
  name: string | null;
  email: string;
  avatarUrl: string | null;
  initials: string;
}

const ITEM_CLASS =
  "flex w-full cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors";

/** Navbar account area: "Sign in" when signed out, a profile menu when signed in. */
export function NavAccount({ user }: { user: NavUser | null }) {
  if (!user) {
    return (
      <Link href="/login" className={buttonClasses("primary", "md")}>
        Sign in
      </Link>
    );
  }
  return <ProfileMenu user={user} />;
}

/** Same footprint as the profile button, shown while the session is read. */
export function NavAccountPlaceholder() {
  return (
    <span
      aria-hidden
      className="inline-block h-8 w-8 rounded-full bg-app-surface-secondary"
    />
  );
}

function ProfileMenu({ user }: { user: NavUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-app-border bg-app-surface-secondary font-mono text-[11px] font-semibold text-accent transition-shadow hover:ring-2 hover:ring-accent/30"
      >
        {user.avatarUrl ? (
          // biome-ignore lint/performance/noImgElement: tiny remote avatar, no optimisation needed
          <img
            src={user.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          user.initials
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-[10px] border border-app-border bg-app-surface p-1.5 shadow-2xl animate-in"
        >
          <div className="px-2.5 py-2">
            {user.name && (
              <div className="truncate text-[13px] font-medium text-text-primary">
                {user.name}
              </div>
            )}
            <div className="truncate font-mono text-[11px] text-text-secondary">
              {user.email}
            </div>
          </div>
          <div className="my-1 h-px bg-app-border" />
          <Link
            href="/dashboard"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={cn(
              ITEM_CLASS,
              "text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary",
            )}
          >
            <LayoutDashboard size={15} strokeWidth={1.5} />
            Dashboard
          </Link>
          <form action={signOut} onSubmit={resetClientData}>
            <button
              type="submit"
              role="menuitem"
              className={cn(ITEM_CLASS, "text-error hover:bg-error/10")}
            >
              <LogOut size={15} strokeWidth={1.5} />
              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
