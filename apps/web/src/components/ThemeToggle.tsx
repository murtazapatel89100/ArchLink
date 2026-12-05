"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "@/components/icons";
import { cn } from "@/lib/cn";

const OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
] as const;

/** Light / dark / system switch. `compact` renders a single cycling button. */
export function ThemeToggle({ compact }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  // The theme is only known on the client; render a stable placeholder until mounted.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const current = mounted ? (theme ?? "dark") : "dark";

  if (compact) {
    const idx = OPTIONS.findIndex((o) => o.value === current);
    const next = OPTIONS[(idx + 1) % OPTIONS.length];
    const { Icon, label } = OPTIONS[Math.max(idx, 0)];
    return (
      <button
        type="button"
        onClick={() => setTheme(next.value)}
        aria-label={`Theme: ${label}. Switch to ${next.label}`}
        title={`Theme: ${label}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
      >
        <Icon size={16} strokeWidth={1.75} />
      </button>
    );
  }

  return (
    <fieldset className="m-0 inline-flex items-center gap-0.5 rounded-[8px] border border-app-border bg-app-surface p-0.5">
      <legend className="sr-only">Theme</legend>
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={() => setTheme(value)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
            current === value
              ? "bg-app-surface-secondary text-text-primary border border-app-border/80"
              : "text-text-secondary hover:text-text-primary border border-transparent",
          )}
        >
          <Icon size={14} strokeWidth={1.75} />
          {label}
        </button>
      ))}
    </fieldset>
  );
}
