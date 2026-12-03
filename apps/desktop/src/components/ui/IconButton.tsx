import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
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
  const rest = omit(
    props,
    "label",
    "shortcut",
    "tooltipSide",
    "variant",
    "size",
    "children",
    "class",
  );

  return (
    <Tooltip label={props.label} shortcut={props.shortcut} side={props.tooltipSide}>
      <button
        type="button"
        aria-label={props.label}
        class={cn(
          "inline-flex items-center justify-center rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-40",
          props.size === "sm" ? "h-7 w-7" : "h-8 w-8",
          VARIANT[props.variant ?? "ghost"],
          props.class,
        )}
        {...rest}
      >
        {props.children}
      </button>
    </Tooltip>
  );
}
