import { Check } from "@/components/icons";
import { cn } from "@/lib/cn";

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  monoLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  monoLabel?: boolean;
}) {
  return (
    <label className="inline-flex items-start gap-2.5 cursor-pointer select-none">
      {/* biome-ignore lint/a11y/useSemanticElements: custom-styled checkbox per the design; role + aria-checked keep it accessible */}
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
        className={cn(
          "mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150 cursor-pointer",
          checked
            ? "bg-accent border-accent text-[#04141A]"
            : "bg-app-surface border-app-border hover:border-text-secondary",
        )}
      >
        {checked && <Check size={11} strokeWidth={2.75} />}
      </button>
      {(label || description) && (
        <div>
          {label && (
            <div
              className={cn(
                "text-[13px] font-medium text-text-primary",
                monoLabel && "font-mono text-accent",
              )}
            >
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
    </label>
  );
}
