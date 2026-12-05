import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TooltipSide = "top" | "right" | "bottom";

const POSITION: Record<TooltipSide, string> = {
  right: "left-full ml-2 top-1/2 -translate-y-1/2",
  bottom: "top-full mt-1.5 left-1/2 -translate-x-1/2",
  top: "bottom-full mb-1.5 left-1/2 -translate-x-1/2",
};

export function Tooltip({
  label,
  shortcut,
  side = "top",
  children,
}: {
  label: string;
  shortcut?: string;
  side?: TooltipSide;
  children: ReactNode;
}) {
  return (
    <span className="relative inline-flex group/tooltip">
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 whitespace-nowrap rounded-[6px] bg-app-surface px-2 py-1 text-[11px] font-medium text-text-primary border border-app-border opacity-0 scale-95 group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 group-focus-within/tooltip:opacity-100 transition-all duration-150 flex items-center gap-1.5 shadow-lg",
          POSITION[side],
        )}
      >
        <span>{label}</span>
        {shortcut && (
          <kbd className="font-mono text-[10px] px-1 rounded bg-app-surface-secondary text-text-secondary border border-app-border">
            {shortcut}
          </kbd>
        )}
      </span>
    </span>
  );
}
