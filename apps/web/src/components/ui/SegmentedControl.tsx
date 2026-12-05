import { cn } from "@/lib/cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "md",
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      className="inline-flex items-center rounded-[8px] border border-app-border bg-app-surface p-0.5 gap-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[6px] font-medium transition-colors duration-150 cursor-pointer",
              size === "sm"
                ? "px-2.5 py-1 text-[12px]"
                : "px-3 py-1.5 text-[13px]",
              active
                ? "bg-app-surface-secondary text-text-primary border border-app-border/80"
                : "text-text-secondary hover:text-text-primary border border-transparent",
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === "number" && (
              <span
                className={cn(
                  "tabular-nums rounded-full px-1.5 text-[11px]",
                  active
                    ? "bg-accent/15 text-accent"
                    : "bg-app-surface-secondary text-text-secondary",
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
