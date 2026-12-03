import { type JSX, splitProps } from "solid-js";
import { cn } from "@/lib/cn";
import { Tooltip, type TooltipSide } from "./Tooltip";

const VARIANT = {
  ghost:
    "text-text-secondary hover:text-text-primary hover:bg-app-surface-secondary border border-transparent",
  secondary:
    "bg-app-surface-secondary text-text-secondary hover:text-text-primary border border-app-border",
  danger: "text-text-secondary hover:text-error hover:bg-error/10 border border-transparent",
} as const;

export interface IconButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  shortcut?: string;
  tooltipSide?: TooltipSide;
  variant?: keyof typeof VARIANT;
  size?: "sm" | "md";
}

export function IconButton(props: IconButtonProps) {
  const [local, rest] = splitProps(props, [
    "label",
    "shortcut",
    "tooltipSide",
    "variant",
    "size",
    "children",
    "class",
  ]);

  return (
    <Tooltip label={local.label} shortcut={local.shortcut} side={local.tooltipSide}>
      <button
        type="button"
        aria-label={local.label}
        class={cn(
          "inline-flex items-center justify-center rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-40",
          local.size === "sm" ? "h-7 w-7" : "h-8 w-8",
          VARIANT[local.variant ?? "ghost"],
          local.class,
        )}
        {...rest}
      >
        {local.children}
      </button>
    </Tooltip>
  );
}
