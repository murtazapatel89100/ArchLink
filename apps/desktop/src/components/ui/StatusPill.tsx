import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Ban, Check, Clock, Sparkles } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { LinkStatus } from "@/lib/mock-data";

const CONFIG: Record<LinkStatus, { text: string; icon: () => JSX.Element; cls: string }> = {
  active: {
    text: "Active",
    icon: () => <Check size={12} strokeWidth={2} />,
    cls: "bg-success/12 text-success border-success/25",
  },
  expiring: {
    text: "Expires in 3d",
    icon: () => <Clock size={12} strokeWidth={1.75} />,
    cls: "bg-warning/12 text-warning border-warning/25",
  },
  expired: {
    text: "Expired",
    icon: () => <Ban size={12} strokeWidth={1.75} />,
    cls: "bg-app-surface-secondary text-text-secondary border-app-border",
  },
};

export interface StatusPillProps {
  status: LinkStatus;
  label?: string;
  isCustomAlias?: boolean;
  showAliasPill?: boolean;
  /** Extra classes for the alias pill, e.g. to hide it at narrow widths. */
  aliasPillClass?: string;
}

export function StatusPill(props: StatusPillProps) {
  const config = () => CONFIG[props.status];
  return (
    <div class="inline-flex items-center gap-1.5 flex-wrap">
      <span
        class={cn(
          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-medium leading-tight",
          config().cls,
        )}
      >
        {config().icon()}
        <span>{props.label || config().text}</span>
      </span>
      <Show when={props.showAliasPill && props.isCustomAlias}>
        <span
          class={cn(
            "inline-flex items-center gap-1 rounded-full border border-app-border bg-transparent px-2 py-0.5 text-[11px] font-medium text-text-secondary",
            props.aliasPillClass,
          )}
        >
          <Sparkles size={10} strokeWidth={1.75} class="text-accent" />
          <span>Custom alias</span>
        </span>
      </Show>
    </div>
  );
}
