import { cn } from "@/lib/cn";

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-4 cursor-pointer select-none">
      {(label || description) && (
        <div className="min-w-0">
          {label && (
            <div className="text-[14px] font-medium text-text-primary">
              {label}
            </div>
          )}
          {description && (
            <div className="text-[12px] text-text-secondary mt-0.5">
              {description}
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer",
          checked
            ? "bg-accent border-accent"
            : "bg-app-surface-secondary border-app-border",
        )}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150",
            checked
              ? "translate-x-4 bg-[#04141A]"
              : "translate-x-0.5 bg-text-secondary",
          )}
        />
      </button>
    </label>
  );
}
