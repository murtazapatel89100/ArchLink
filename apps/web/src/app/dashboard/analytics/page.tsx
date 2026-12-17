"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClicksAreaChart, Sparkline } from "@/components/charts";
import { ArrowUpRight } from "@/components/icons";
import { DomainBadge, SegmentedControl, StatusPill } from "@/components/ui";
import { getOverview } from "@/lib/actions";
import { hostOf } from "@/lib/adapters";
import { useAction, useLinks } from "@/lib/client-data";
import { cn } from "@/lib/cn";

type Range = "7d" | "30d" | "90d";

const RANGE_DAYS: Record<Range, number> = { "7d": 7, "30d": 30, "90d": 90 };

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
      <div className="text-[12px] font-medium text-text-secondary">{label}</div>
      <div className="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums truncate">
        {value}
      </div>
      <div className="mt-1 text-[11px] text-text-secondary truncate">
        {hint}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const links = useLinks().data ?? [];
  const [range, setRange] = useState<Range>("30d");
  const days = RANGE_DAYS[range];
  const overview = useAction(() => getOverview(days), String(days));
  const data = overview.data;
  const byCode = new Map(links.map((l) => [l.code, l]));
  const topLinks = data?.topLinks.slice(0, 5) ?? [];
  const top = topLinks[0];
  const open = (code: string) => router.push(`/dashboard/links/${code}`);

  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-4 sm:px-6 min-h-[56px] py-2">
        <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
          Analytics
        </h1>
        <SegmentedControl
          size="sm"
          value={range}
          onChange={setRange}
          options={[
            { value: "7d", label: "7d" },
            { value: "30d", label: "30d" },
            { value: "90d", label: "90d" },
          ]}
        />
      </div>

      <div className="w-full max-w-[1200px] mx-auto p-4 sm:p-6 space-y-5">
        {overview.error && !data && (
          <div
            role="alert"
            className="rounded-[12px] border border-app-border bg-app-surface px-5 py-4 text-[13px] text-text-secondary"
          >
            Couldn't load analytics: {overview.error.detail}{" "}
            <button
              type="button"
              onClick={overview.reload}
              className="text-accent hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        <div
          aria-busy={overview.loading || undefined}
          className={cn(
            "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity",
            overview.loading && "opacity-60",
          )}
        >
          <StatCard
            label="Total clicks (all links)"
            value={data ? data.totalClicks.toLocaleString() : "—"}
            hint="All-time redirects"
          />
          <StatCard
            label={`Clicks in ${range}`}
            value={data ? data.clicksInRange.toLocaleString() : "—"}
            hint={`Last ${days} days, UTC`}
          />
          <StatCard
            label="Links"
            value={data ? data.links.toLocaleString() : "—"}
            hint="Short links you own"
          />
          <StatCard
            label={`Top link (${range})`}
            value={top ? `/${top.code}` : "—"}
            hint={
              top
                ? `${top.clicks.toLocaleString()} clicks`
                : "No clicks in this range"
            }
          />
        </div>

        <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-text-primary">
                Global clicks per day
              </h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                Redirects across all your links, last {days} days
              </p>
            </div>
            <span className="font-mono text-[12px] text-accent">UTC</span>
          </div>
          <ClicksAreaChart points={data?.dailySeries ?? []} height={235} />
        </div>

        <div className="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
            <div>
              <h2 className="text-[14px] font-semibold text-text-primary">
                Top 5 links ({range})
              </h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                Click a row to inspect per-link geographic and device analytics
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-app-border bg-app-bg/35 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                  <th className="py-2.5 pl-5 pr-3">Rank</th>
                  <th className="py-2.5 px-3">Short Link</th>
                  <th className="hidden md:table-cell py-2.5 px-3">
                    Destination
                  </th>
                  <th className="hidden lg:table-cell py-2.5 px-3">
                    14d Trend
                  </th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">
                    Clicks ({range})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border text-[13px]">
                {topLinks.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-8 text-center text-text-secondary"
                    >
                      {data ? "No clicks in this range yet." : "Loading…"}
                    </td>
                  </tr>
                )}
                {topLinks.map((top, idx) => {
                  const lnk = byCode.get(top.code);
                  return (
                    <tr
                      key={top.code}
                      onClick={() => open(top.code)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") open(top.code);
                      }}
                      tabIndex={0}
                      className="hover:bg-app-surface-secondary/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-[12px] text-text-secondary tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-3 font-mono font-medium text-accent whitespace-nowrap">
                        {top.shortDisplay}
                      </td>
                      <td className="hidden md:table-cell py-3 px-3 max-w-[320px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <DomainBadge domain={hostOf(top.targetUrl)} />
                          <span className="font-mono text-[12px] text-text-secondary truncate">
                            {top.targetUrl}
                          </span>
                        </div>
                      </td>
                      <td className="hidden lg:table-cell py-3 px-3">
                        {lnk && (
                          <Sparkline
                            data={lnk.sparkline}
                            muted={lnk.status === "expired"}
                          />
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {lnk && (
                          <StatusPill
                            status={lnk.status}
                            label={
                              lnk.status === "active"
                                ? "Active"
                                : lnk.expiresLabel
                            }
                          />
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-text-primary tabular-nums">
                          {top.clicks.toLocaleString()}
                          <ArrowUpRight
                            size={13}
                            className="text-text-secondary"
                          />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
