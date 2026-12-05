import type { ReactNode } from "react";
import { Ban, Check, Clock, Sparkles } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { LinkStatus } from "@/lib/mock-data";

const CONFIG: Record<
  LinkStatus,
  { text: string; icon: ReactNode; cls: string }
> = {
  active: {
    text: "Active",
    icon: <Check size={12} strokeWidth={2} />,
    cls: "bg-success/12 text-success border-success/25",
  },
  expiring: {
    text: "Expires in 3d",
    icon: <Clock size={12} strokeWidth={1.75} />,
    cls: "bg-warning/12 text-warning border-warning/25",
  },
  expired: {
    text: "Expired",
    icon: <Ban size={12} strokeWidth={1.75} />,
    cls: "bg-app-surface-secondary text-text-secondary border-app-border",
  },
};

export function StatusPill({
  status,
  label,
  isCustomAlias,
  showAliasPill,
  aliasPillClassName,
}: {
  status: LinkStatus;
  label?: string;
  isCustomAlias?: boolean;
  showAliasPill?: boolean;
  aliasPillClassName?: string;
}) {
  const config = CONFIG[status];
  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-medium leading-tight",
          config.cls,
        )}
      >
        {config.icon}
        <span>{label || config.text}</span>
      </span>
      {showAliasPill && isCustomAlias && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-app-border bg-transparent px-2 py-0.5 text-[11px] font-medium text-text-secondary",
            aliasPillClassName,
          )}
        >
          <Sparkles size={10} strokeWidth={1.75} className="text-accent" />
          <span>Custom alias</span>
        </span>
      )}
    </div>
  );
}
