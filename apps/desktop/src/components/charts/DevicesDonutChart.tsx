import { createMemo, createSignal, For, Show } from "solid-js";
import { cn } from "@/lib/cn";
import type { DeviceStat } from "@/lib/mock-data";

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DevicesDonutChart(props: { devices: DeviceStat[] }) {
  const [hovered, setHovered] = createSignal<DeviceStat["type"] | null>(null);

  const total = () => props.devices.reduce((s, d) => s + d.clicks, 0);
  const activeDevice = () => props.devices.find((d) => d.type === hovered());

  // Precompute each segment's dash array/offset (cumulative, so derived once per data change).
  const segments = createMemo(() => {
    let cumulative = 0;
    return props.devices
      .filter((d) => d.percentage > 0)
      .map((dev) => {
        const segLen = (dev.percentage / 100) * CIRCUMFERENCE;
        const seg = {
          dev,
          dashArray: `${Math.max(segLen - 2, 1)} ${CIRCUMFERENCE}`,
          dashOffset: -cumulative,
        };
        cumulative += segLen;
        return seg;
      });
  });

  return (
    <div class="flex flex-col sm:flex-row items-center gap-6">
      <div class="relative h-36 w-36 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 132 132" class="h-36 w-36 -rotate-90" role="img" aria-label="Devices">
          <circle
            cx="66"
            cy="66"
            r={RADIUS}
            fill="none"
            stroke="var(--app-surface-secondary)"
            stroke-width="16"
          />
          <For each={segments()}>
            {(seg) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: hover only highlights; values are in the legend
              <circle
                cx="66"
                cy="66"
                r={RADIUS}
                fill="none"
                stroke={seg.dev.color}
                stroke-width={hovered() === seg.dev.type ? 19 : 16}
                stroke-dasharray={seg.dashArray}
                stroke-dashoffset={seg.dashOffset}
                class="transition-all duration-150 cursor-pointer"
                onMouseEnter={() => setHovered(seg.dev.type)}
                onMouseLeave={() => setHovered(null)}
              />
            )}
          </For>
        </svg>
        <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span class="font-mono text-[18px] font-semibold text-text-primary tabular-nums">
            <Show when={activeDevice()} fallback={total().toLocaleString()}>
              {(d) => <>{d().percentage}%</>}
            </Show>
          </span>
          <span class="text-[11px] text-text-secondary">{activeDevice()?.type ?? "Total"}</span>
        </div>
      </div>

      <div class="flex-1 w-full space-y-2">
        <For each={props.devices}>
          {(dev) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: hover only highlights the matching donut segment
            <div
              role="presentation"
              onMouseEnter={() => setHovered(dev.type)}
              onMouseLeave={() => setHovered(null)}
              class={cn(
                "flex items-center justify-between rounded-[6px] px-2 py-1 text-[13px] transition-colors",
                hovered() === dev.type && "bg-app-surface-secondary",
              )}
            >
              <div class="flex items-center gap-2">
                <span
                  class="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ "background-color": dev.color }}
                />
                <span class="text-text-primary">{dev.type}</span>
              </div>
              <div class="flex items-center gap-3 font-mono text-[12px] tabular-nums">
                <span class="text-text-primary">{dev.clicks.toLocaleString()}</span>
                <span class="w-9 text-right text-text-secondary">{dev.percentage}%</span>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
