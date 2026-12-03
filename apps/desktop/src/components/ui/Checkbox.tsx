import { Show } from "solid-js";
import { Check } from "@/components/icons";
import { cn } from "@/lib/cn";

export interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  monoLabel?: boolean;
}

export function Checkbox(props: CheckboxProps) {
  return (
    <label class="inline-flex items-start gap-2.5 cursor-pointer select-none">
      {/* biome-ignore lint/a11y/useSemanticElements: custom-styled checkbox per the design; role + aria-checked keep it accessible */}
      <button
        type="button"
        role="checkbox"
        aria-checked={props.checked ? "true" : "false"}
        onClick={(e) => {
          e.stopPropagation();
          props.onChange(!props.checked);
        }}
        class={cn(
          "mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150 cursor-pointer",
          props.checked
            ? "bg-accent border-accent text-[#04141A]"
            : "bg-app-surface border-app-border hover:border-text-secondary",
        )}
      >
        <Show when={props.checked}>
          <Check size={11} strokeWidth={2.75} />
        </Show>
      </button>
      <Show when={props.label || props.description}>
        <div>
          <Show when={props.label}>
            <div
              class={cn(
                "text-[13px] font-medium text-text-primary",
                props.monoLabel && "font-mono text-accent",
              )}
            >
              {props.label}
            </div>
          </Show>
          <Show when={props.description}>
            <div class="text-[12px] text-text-secondary mt-0.5">{props.description}</div>
          </Show>
        </div>
      </Show>
    </label>
  );
}
