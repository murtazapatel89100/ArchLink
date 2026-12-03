import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import type { DailyPoint } from "@/lib/mock-data";

const W = 760;
const PAD_L = 36;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 28;
const GRID_STEPS = [0, 0.5, 1];

export function ClicksAreaChart(props: { points: DailyPoint[]; height?: number }) {
  const gradId = createUniqueId();
  const [hoverIdx, setHoverIdx] = createSignal<number | null>(null);

  const h = () => props.height ?? 220;
  const plotW = W - PAD_L - PAD_R;
  const plotH = () => h() - PAD_T - PAD_B;

  const chart = createMemo(() => {
    const maxVal = Math.max(...props.points.map((p) => p.clicks), 10);
    const niceMax = Math.ceil(maxVal / 25) * 25;
    const coords = props.points.map((p, idx) => ({
      ...p,
      x: PAD_L + (idx / Math.max(props.points.length - 1, 1)) * plotW,
      y: PAD_T + plotH() - (p.clicks / niceMax) * plotH(),
    }));
    const line = coords
      .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    const base = PAD_T + plotH();
    const area = coords.length
      ? `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${base} L ${coords[0].x.toFixed(1)} ${base} Z`
      : "";
    const labels = coords.filter(
      (_, idx) =>
        idx === 0 ||
        idx === Math.floor(coords.length / 2) ||
        idx === coords.length - 1 ||
        idx % 6 === 0,
    );
    return { niceMax, coords, line, area, labels };
  });

  const active = () => {
    const idx = hoverIdx();
    return idx === null ? undefined : chart().coords[idx];
  };

  return (
    <Show when={props.points.length > 0}>
      <div class="relative w-full select-none">
        <svg
          viewBox={`0 0 ${W} ${h()}`}
          class="w-full h-auto overflow-visible"
          role="img"
          aria-label="Clicks per day"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="var(--brand-from)" stop-opacity="0.34" />
              <stop offset="55%" stop-color="var(--brand-to)" stop-opacity="0.18" />
              <stop offset="100%" stop-color="var(--brand-to)" stop-opacity="0.0" />
            </linearGradient>
          </defs>

          <For each={GRID_STEPS}>
            {(step) => {
              const y = () => PAD_T + plotH() - step * plotH();
              return (
                <g>
                  <line
                    x1={PAD_L}
                    y1={y()}
                    x2={W - PAD_R}
                    y2={y()}
                    stroke="var(--app-border)"
                    stroke-dasharray={step === 0 ? undefined : "3 3"}
                    stroke-width="1"
                  />
                  <text
                    x={PAD_L - 8}
                    y={y() + 3.5}
                    text-anchor="end"
                    class="fill-[var(--text-secondary)] font-mono text-[10px]"
                  >
                    {Math.round(step * chart().niceMax)}
                  </text>
                </g>
              );
            }}
          </For>

          <For each={chart().labels}>
            {(c) => (
              <text
                x={c.x}
                y={h() - 6}
                text-anchor="middle"
                class="fill-[var(--text-secondary)] font-mono text-[10px]"
              >
                {c.date}
              </text>
            )}
          </For>

          <path d={chart().area} fill={`url(#${gradId})`} />
          <path
            d={chart().line}
            fill="none"
            stroke="var(--accent)"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <Show when={active()}>
            {(p) => (
              <g>
                <line
                  x1={p().x}
                  y1={PAD_T}
                  x2={p().x}
                  y2={PAD_T + plotH()}
                  stroke="var(--accent)"
                  stroke-opacity="0.45"
                  stroke-dasharray="3 3"
                />
                <circle
                  cx={p().x}
                  cy={p().y}
                  r="5"
                  fill="var(--app-surface)"
                  stroke="var(--accent)"
                  stroke-width="2.5"
                />
              </g>
            )}
          </Show>

          <For each={chart().coords}>
            {(c, idx) => {
              const colW = () => plotW / chart().coords.length;
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: hover only reveals a tooltip; values are also on the axis
                <rect
                  x={c.x - colW() / 2}
                  y={PAD_T}
                  width={colW()}
                  height={plotH()}
                  fill="transparent"
                  class="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(idx())}
                />
              );
            }}
          </For>
        </svg>

        <Show when={active()}>
          {(p) => (
            <div
              style={{ left: `${Math.min(Math.max((p().x / W) * 100, 10), 86)}%` }}
              class="pointer-events-none absolute top-1 -translate-x-1/2 rounded-[8px] border border-app-border bg-app-surface/95 backdrop-blur-md px-2.5 py-1.5 shadow-lg"
            >
              <div class="font-mono text-[10px] text-text-secondary">{p().date}</div>
              <div class="font-mono text-[13px] font-semibold text-text-primary tabular-nums">
                {p().clicks.toLocaleString()}{" "}
                <span class="font-sans text-[11px] font-normal text-text-secondary">clicks</span>
              </div>
            </div>
          )}
        </Show>
      </div>
    </Show>
  );
}
