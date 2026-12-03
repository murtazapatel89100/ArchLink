import { Show } from "solid-js";
import { cn } from "@/lib/cn";

export interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
}

export function Toggle(props: ToggleProps) {
  return (
    <label class="flex items-center justify-between gap-4 cursor-pointer select-none">
      <Show when={props.label || props.description}>
        <div class="min-w-0">
          <Show when={props.label}>
            <div class="text-[14px] font-medium text-text-primary">{props.label}</div>
          </Show>
          <Show when={props.description}>
            <div class="text-[12px] text-text-secondary mt-0.5">{props.description}</div>
          </Show>
        </div>
      </Show>
      <button
        type="button"
        role="switch"
        aria-checked={props.checked ? "true" : "false"}
        onClick={() => props.onChange(!props.checked)}
        class={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer",
          props.checked ? "bg-accent border-accent" : "bg-app-surface-secondary border-app-border",
        )}
      >
        <span
          class={cn(
            "inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150",
            props.checked ? "translate-x-4 bg-[#04141A]" : "translate-x-0.5 bg-text-secondary",
          )}
        />
      </button>
    </label>
  );
}
