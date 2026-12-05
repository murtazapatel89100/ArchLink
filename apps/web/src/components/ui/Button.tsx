import type { ButtonHTMLAttributes, ReactNode } from "react";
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

export const buttonClasses = (
  variant: ButtonVariant = "secondary",
  size: "sm" | "md" | "lg" = "md",
) =>
  cn(
    "inline-flex items-center justify-center rounded-[8px] transition-all duration-150 ease-out cursor-pointer disabled:opacity-45 disabled:pointer-events-none select-none shrink-0",
    size === "sm" && "h-7 px-2.5 text-xs gap-1.5",
    size === "md" && "h-9 px-3.5 text-[14px] gap-2",
    size === "lg" && "h-11 px-5 text-[15px] gap-2",
    VARIANT[variant],
  );

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(buttonClasses(variant, size), className)}
      {...rest}
    >
      {loading ? (
        <Loader2 size={15} strokeWidth={1.75} className="animate-spin" />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
