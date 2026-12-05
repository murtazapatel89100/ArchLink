"use client";

import { useId, useMemo, useState } from "react";
import type { DailyPoint } from "@/lib/mock-data";

const W = 760;
const PAD_L = 36;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 28;
const GRID_STEPS = [0, 0.5, 1];

export function ClicksAreaChart({
  points,
  height = 220,
}: {
  points: DailyPoint[];
  height?: number;
}) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const plotW = W - PAD_L - PAD_R;
  const plotH = height - PAD_T - PAD_B;

  const chart = useMemo(() => {
    const maxVal = Math.max(...points.map((p) => p.clicks), 10);
    const niceMax = Math.ceil(maxVal / 25) * 25;
    const coords = points.map((p, idx) => ({
      ...p,
      x: PAD_L + (idx / Math.max(points.length - 1, 1)) * plotW,
      y: PAD_T + plotH - (p.clicks / niceMax) * plotH,
    }));
    const line = coords
      .map(
        (c, idx) =>
          `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`,
      )
      .join(" ");
    const base = PAD_T + plotH;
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
  }, [points, plotW, plotH]);

  if (!points.length) return null;
  const active = hoverIdx === null ? undefined : chart.coords[hoverIdx];
  const colW = plotW / chart.coords.length;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Clicks per day"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop
              offset="0%"
              stopColor="var(--brand-from)"
              stopOpacity="0.34"
            />
            <stop offset="55%" stopColor="var(--brand-to)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--brand-to)" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {GRID_STEPS.map((step) => {
          const y = PAD_T + plotH - step * plotH;
          return (
            <g key={step}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke="var(--app-border)"
                strokeDasharray={step === 0 ? undefined : "3 3"}
                strokeWidth="1"
              />
              <text
                x={PAD_L - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[var(--text-secondary)] font-mono text-[10px]"
              >
                {Math.round(step * chart.niceMax)}
              </text>
            </g>
          );
        })}
        {chart.labels.map((c) => (
          <text
            key={c.date}
            x={c.x}
            y={height - 6}
            textAnchor="middle"
            className="fill-[var(--text-secondary)] font-mono text-[10px]"
          >
            {c.date}
          </text>
        ))}
        <path d={chart.area} fill={`url(#${gradId})`} />
        <path
          d={chart.line}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {active && (
          <g>
            <line
              x1={active.x}
              y1={PAD_T}
              x2={active.x}
              y2={PAD_T + plotH}
              stroke="var(--accent)"
              strokeOpacity="0.45"
              strokeDasharray="3 3"
            />
            <circle
              cx={active.x}
              cy={active.y}
              r="5"
              fill="var(--app-surface)"
              stroke="var(--accent)"
              strokeWidth="2.5"
            />
          </g>
        )}
        {chart.coords.map((c, idx) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: hover only reveals a tooltip; values are also on the axis
          <rect
            key={`${c.date}-${c.x}`}
            x={c.x - colW / 2}
            y={PAD_T}
            width={colW}
            height={plotH}
            fill="transparent"
            className="cursor-crosshair"
            onMouseEnter={() => setHoverIdx(idx)}
          />
        ))}
      </svg>
      {active && (
        <div
          style={{
            left: `${Math.min(Math.max((active.x / W) * 100, 10), 86)}%`,
          }}
          className="pointer-events-none absolute top-1 -translate-x-1/2 rounded-[8px] border border-app-border bg-app-surface/95 backdrop-blur-md px-2.5 py-1.5 shadow-lg"
        >
          <div className="font-mono text-[10px] text-text-secondary">
            {active.date}
          </div>
          <div className="font-mono text-[13px] font-semibold text-text-primary tabular-nums">
            {active.clicks.toLocaleString()}{" "}
            <span className="font-sans text-[11px] font-normal text-text-secondary">
              clicks
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
