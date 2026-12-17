import { Match, Switch } from "solid-js";
import { Globe } from "@/components/icons";
import type { CountryStat } from "@/lib/mock-data";

const FLAG_CLASS = "h-3.5 w-5 rounded-[2px] shrink-0 border border-white/10";

/** Flag for an ISO-3166 alpha-2 code; "XX" (unknown) shows a globe. */
export function FlagIcon(props: { code: CountryStat["code"] }) {
  return (
    <Switch
      fallback={
        // Any other ISO code: a neutral chip with the code (emoji flags don't render on Windows).
        <span class="inline-flex h-3.5 w-5 items-center justify-center rounded-[2px] border border-app-border bg-app-surface-secondary font-mono text-[8px] font-semibold leading-none text-text-secondary shrink-0">
          {props.code.toUpperCase()}
        </span>
      }
    >
      <Match when={props.code === "XX" || props.code.length !== 2}>
        <span class="inline-flex h-3.5 w-5 items-center justify-center rounded-[2px] border border-app-border bg-app-surface-secondary text-text-secondary shrink-0">
          <Globe size={10} strokeWidth={1.75} />
        </span>
      </Match>
      <Match when={props.code === "IN"}>
        <svg viewBox="0 0 20 14" class={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="4.67" fill="#FF9933" />
          <rect y="4.67" width="20" height="4.67" fill="#FFFFFF" />
          <rect y="9.33" width="20" height="4.67" fill="#138808" />
          <circle cx="10" cy="7" r="1.6" fill="none" stroke="#000080" stroke-width="0.7" />
        </svg>
      </Match>
      <Match when={props.code === "US"}>
        <svg viewBox="0 0 20 14" class={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="14" fill="#B22234" />
          <rect y="2" width="20" height="2" fill="#FFFFFF" />
          <rect y="6" width="20" height="2" fill="#FFFFFF" />
          <rect y="10" width="20" height="2" fill="#FFFFFF" />
          <rect width="9" height="8" fill="#3C3B6E" />
        </svg>
      </Match>
      <Match when={props.code === "DE"}>
        <svg viewBox="0 0 20 14" class={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="4.67" fill="#111827" />
          <rect y="4.67" width="20" height="4.67" fill="#DD0000" />
          <rect y="9.33" width="20" height="4.67" fill="#FFCE00" />
        </svg>
      </Match>
      <Match when={props.code === "GB"}>
        <svg viewBox="0 0 20 14" class={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="14" fill="#012169" />
          <path d="M0 0 L20 14 M20 0 L0 14" stroke="#FFFFFF" stroke-width="2.4" />
          <path d="M10 0 V14 M0 7 H20" stroke="#FFFFFF" stroke-width="4" />
          <path d="M10 0 V14 M0 7 H20" stroke="#C8102E" stroke-width="2.2" />
        </svg>
      </Match>
    </Switch>
  );
}
