import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Kbd({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded-[5px] border border-app-border bg-app-surface-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-text-secondary select-none",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
