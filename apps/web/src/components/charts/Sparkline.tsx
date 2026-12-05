import { useId } from "react";

const W = 76;
const H = 24;

export function Sparkline({
  data,
  muted,
}: {
  data: number[];
  muted?: boolean;
}) {
  const gradId = useId();
  const stroke = muted ? "var(--text-secondary)" : "var(--accent)";

  if (data.every((v) => v === 0)) {
    return (
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="shrink-0 opacity-45"
        aria-hidden="true"
      >
        <line
          x1="2"
          y1={H - 5}
          x2={W - 2}
          y2={H - 5}
          stroke="var(--text-secondary)"
          strokeWidth="1.25"
          strokeDasharray="2 2"
        />
      </svg>
    );
  }

  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => ({
    x: 2 + (i / Math.max(data.length - 1, 1)) * (W - 4),
    y: H - 3 - (v / max) * (H - 7),
  }));
  const line = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${H - 1} L ${pts[0].x.toFixed(1)} ${H - 1} Z`;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
