import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Tooltip, type TooltipSide } from "./Tooltip";

const VARIANT = {
  ghost:
    "text-text-secondary hover:text-text-primary hover:bg-app-surface-secondary border border-transparent",
  secondary:
    "bg-app-surface-secondary text-text-secondary hover:text-text-primary border border-app-border",
  danger:
    "text-text-secondary hover:text-error hover:bg-error/10 border border-transparent",
} as const;

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  shortcut?: string;
  tooltipSide?: TooltipSide;
  variant?: keyof typeof VARIANT;
  size?: "sm" | "md";
}

export function IconButton({
  label,
  shortcut,
  tooltipSide,
  variant = "ghost",
  size = "md",
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip label={label} shortcut={shortcut} side={tooltipSide}>
      <button
        type="button"
        aria-label={label}
        className={cn(
          "inline-flex items-center justify-center rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-40",
          size === "sm" ? "h-7 w-7" : "h-8 w-8",
          VARIANT[variant],
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    </Tooltip>
  );
}
