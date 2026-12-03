import { createMemo, createUniqueId, Show } from "solid-js";

const W = 76;
const H = 24;

export function Sparkline(props: { data: number[]; muted?: boolean }) {
  const gradId = createUniqueId();
  const allZero = () => props.data.every((v) => v === 0);
  const stroke = () => (props.muted ? "var(--text-secondary)" : "var(--accent)");

  const paths = createMemo(() => {
    const max = Math.max(...props.data, 1);
    const pts = props.data.map((v, i) => ({
      x: 2 + (i / Math.max(props.data.length - 1, 1)) * (W - 4),
      y: H - 3 - (v / max) * (H - 7),
    }));
    const line = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${H - 1} L ${pts[0].x.toFixed(1)} ${H - 1} Z`;
    return { line, area };
  });

  return (
    <Show
      when={!allZero()}
      fallback={
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          class="shrink-0 opacity-45"
          aria-hidden="true"
        >
          <line
            x1="2"
            y1={H - 5}
            x2={W - 2}
            y2={H - 5}
            stroke="var(--text-secondary)"
            stroke-width="1.25"
            stroke-dasharray="2 2"
          />
        </svg>
      }
    >
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        class="shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color={stroke()} stop-opacity="0.28" />
            <stop offset="100%" stop-color={stroke()} stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d={paths().area} fill={`url(#${gradId})`} />
        <path
          d={paths().line}
          fill="none"
          stroke={stroke()}
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </Show>
  );
}
