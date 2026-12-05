"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { DeviceStat } from "@/lib/mock-data";

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DevicesDonutChart({ devices }: { devices: DeviceStat[] }) {
  const [hovered, setHovered] = useState<DeviceStat["type"] | null>(null);
  const total = devices.reduce((s, d) => s + d.clicks, 0);
  const activeDevice = devices.find((d) => d.type === hovered);

  const segments = useMemo(() => {
    let cumulative = 0;
    return devices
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
  }, [devices]);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
        <svg
          viewBox="0 0 132 132"
          className="h-36 w-36 -rotate-90"
          role="img"
          aria-label="Devices"
        >
          <circle
            cx="66"
            cy="66"
            r={RADIUS}
            fill="none"
            stroke="var(--app-surface-secondary)"
            strokeWidth="16"
          />
          {segments.map((seg) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: hover only highlights; values are in the legend
            <circle
              key={seg.dev.type}
              cx="66"
              cy="66"
              r={RADIUS}
              fill="none"
              stroke={seg.dev.color}
              strokeWidth={hovered === seg.dev.type ? 19 : 16}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              className="transition-all duration-150 cursor-pointer"
              onMouseEnter={() => setHovered(seg.dev.type)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[18px] font-semibold text-text-primary tabular-nums">
            {activeDevice
              ? `${activeDevice.percentage}%`
              : total.toLocaleString()}
          </span>
          <span className="text-[11px] text-text-secondary">
            {activeDevice?.type ?? "Total"}
          </span>
        </div>
      </div>
      <div className="flex-1 w-full space-y-2">
        {devices.map((dev) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: hover only highlights the matching donut segment
          <div
            key={dev.type}
            role="presentation"
            onMouseEnter={() => setHovered(dev.type)}
            onMouseLeave={() => setHovered(null)}
            className={cn(
              "flex items-center justify-between rounded-[6px] px-2 py-1 text-[13px] transition-colors",
              hovered === dev.type && "bg-app-surface-secondary",
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: dev.color }}
              />
              <span className="text-text-primary">{dev.type}</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[12px] tabular-nums">
              <span className="text-text-primary">
                {dev.clicks.toLocaleString()}
              </span>
              <span className="w-9 text-right text-text-secondary">
                {dev.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
