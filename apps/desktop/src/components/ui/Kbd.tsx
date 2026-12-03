import type { JSX } from "@solidjs/web";
import { cn } from "@/lib/cn";

export function Kbd(props: { children: JSX.Element; class?: string }) {
  return (
    <kbd
      class={cn(
        "inline-flex items-center justify-center rounded-[5px] border border-app-border bg-app-surface-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-text-secondary select-none",
        props.class,
      )}
    >
      {props.children}
    </kbd>
  );
}
