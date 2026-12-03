import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";
import { Loader2 } from "@/components/icons";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "brand-gradient brand-glow text-[#04141A] font-semibold hover:brightness-105 active:brightness-95 border border-transparent",
  secondary:
    "bg-app-surface-secondary text-text-primary border border-app-border hover:border-[var(--card-hover-border)] hover:bg-app-surface-secondary/80 active:scale-[0.99] font-medium",
  ghost:
    "bg-transparent text-text-secondary hover:text-text-primary hover:bg-app-surface-secondary border border-transparent font-medium",
  danger:
    "bg-error/12 text-error border border-error/30 hover:bg-error hover:text-white hover:border-error font-medium",
};

export interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  loading?: boolean;
  leftIcon?: JSX.Element;
  rightIcon?: JSX.Element;
}

export function Button(props: ButtonProps) {
  const rest = omit(
    props,
    "variant",
    "size",
    "loading",
    "leftIcon",
    "rightIcon",
    "children",
    "disabled",
    "class",
    "type",
  );

  return (
    <button
      type={props.type ?? "button"}
      disabled={props.disabled || props.loading}
      class={cn(
        "inline-flex items-center justify-center rounded-[8px] transition-all duration-150 ease-out cursor-pointer disabled:opacity-45 disabled:pointer-events-none select-none shrink-0",
        props.size === "sm" ? "h-7 px-2.5 text-xs gap-1.5" : "h-9 px-3.5 text-[14px] gap-2",
        VARIANT[props.variant ?? "secondary"],
        props.class,
      )}
      {...rest}
    >
      <Show when={props.loading} fallback={props.leftIcon}>
        <Loader2 size={15} strokeWidth={1.75} class="animate-spin" />
      </Show>
      {props.children}
      <Show when={!props.loading}>{props.rightIcon}</Show>
    </button>
  );
}
