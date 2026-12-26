"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Github, Menu, X } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArchLogoTile } from "@/components/ui";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

const LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/docs", label: "Docs" },
];

/** `account` is the sign-in button or profile menu, rendered on the server from the session. */
export function Navbar({ account }: { account: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-app-border bg-app-bg/75 backdrop-blur-[12px]">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6"
      >
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label="ArchLink home"
          >
            <ArchLogoTile size={24} radius={6} />
            <span className="text-[16px] font-semibold tracking-tight text-text-primary">
              {site.name}
            </span>
          </Link>
          <div className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-[8px] px-3 py-1.5 text-[14px] font-medium text-text-secondary transition-colors hover:bg-app-surface-secondary hover:text-text-primary"
              >
                {l.label}
              </Link>
            ))}
            <a
              href={site.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[14px] font-medium text-text-secondary transition-colors hover:bg-app-surface-secondary hover:text-text-primary"
            >
              <Github size={15} strokeWidth={1.75} />
              GitHub
            </a>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          {account}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-text-secondary transition-colors hover:bg-app-surface-secondary hover:text-text-primary md:hidden"
          >
            {open ? (
              <X size={18} strokeWidth={1.75} />
            ) : (
              <Menu size={18} strokeWidth={1.75} />
            )}
          </button>
        </div>
      </nav>

      <div
        id="mobile-menu"
        className={cn(
          "border-t border-app-border bg-app-surface px-4 py-3 md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <div className="flex flex-col gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-[8px] px-3 py-2 text-[14px] font-medium text-text-primary hover:bg-app-surface-secondary"
            >
              {l.label}
            </Link>
          ))}
          <a
            href={site.github}
            target="_blank"
            rel="noreferrer"
            className="rounded-[8px] px-3 py-2 text-[14px] font-medium text-text-primary hover:bg-app-surface-secondary"
          >
            GitHub
          </a>
        </div>
      </div>
    </header>
  );
}
