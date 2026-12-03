import { Show } from "solid-js";
import { ArrowUpRight } from "@/components/icons";
import { cn } from "@/lib/cn";

const PALETTE: Record<string, { label: string; cls: string }> = {
  "github.com": { label: "GH", cls: "bg-white/10 text-text-primary" },
  "news.ycombinator.com": { label: "Y", cls: "bg-[#FF6600]/20 text-[#FF6600]" },
  "twitter.com": { label: "X", cls: "bg-sky-500/15 text-sky-400" },
  "linkedin.com": { label: "in", cls: "bg-blue-500/15 text-blue-400" },
  "speakerdeck.com": { label: "SD", cls: "bg-emerald-500/15 text-emerald-400" },
  "drive.google.com": { label: "GD", cls: "bg-amber-500/15 text-amber-400" },
  "example.com": { label: "EX", cls: "bg-violet-500/15 text-violet-400" },
  "archsuite.dev": { label: "AR", cls: "bg-accent/15 text-accent" },
  "crates.io": { label: "RS", cls: "bg-orange-500/15 text-orange-400" },
};

export function DomainBadge(props: { domain: string }) {
  const info = () =>
    PALETTE[props.domain] ?? {
      label: props.domain.slice(0, 2).toUpperCase(),
      cls: "bg-app-surface-secondary text-text-secondary",
    };

  return (
    <Show
      when={props.domain !== "direct"}
      fallback={
        <span class="inline-flex h-4 w-4 items-center justify-center rounded-[4px] bg-accent/12 text-accent shrink-0">
          <ArrowUpRight size={11} strokeWidth={2} />
        </span>
      }
    >
      <span
        class={cn(
          "inline-flex h-4 w-4 items-center justify-center rounded-[4px] font-mono text-[9px] font-semibold shrink-0 border border-app-border/60",
          info().cls,
        )}
      >
        {info().label}
      </span>
    </Show>
  );
}
