"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClicksAreaChart, Sparkline } from "@/components/charts";
import { ArrowUpRight, TrendingUp } from "@/components/icons";
import {
  DomainBadge,
  FlagIcon,
  SegmentedControl,
  StatusPill,
} from "@/components/ui";
import { GLOBAL_DAILY_CLICKS } from "@/lib/mock-data";
import { site } from "@/lib/site";
import { useLinks } from "@/lib/store";

type Range = "7d" | "30d" | "90d";

export default function AnalyticsPage() {
  const router = useRouter();
  const links = useLinks();
  const [range, setRange] = useState<Range>("30d");

  const host = site.shortHost;
  const totalClicks = links.reduce((sum, l) => sum + l.clicks, 0);
  const topFive = [...links].sort((a, b) => b.clicks - a.clicks).slice(0, 5);
  const series =
    range === "7d" ? GLOBAL_DAILY_CLICKS.slice(-7) : GLOBAL_DAILY_CLICKS;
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-text-secondary">
                Total clicks (all links)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 font-mono text-[11px] text-success">
                <TrendingUp size={11} /> +21.8%
              </span>
            </div>
            <div className="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
              {totalClicks.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-text-secondary">
              Across {links.length} short link{links.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
            <div className="text-[12px] font-medium text-text-secondary">
              Links created this month
            </div>
            <div className="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
              28
            </div>
            <div className="mt-1 text-[11px] text-text-secondary">
              19 generated · 9 custom aliases
            </div>
          </div>

          <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
            <div className="text-[12px] font-medium text-text-secondary">
              Top country
            </div>
            <div className="mt-2.5 flex items-center gap-2.5">
              <FlagIcon code="IN" />
              <span className="text-[20px] font-semibold text-text-primary">
                India
              </span>
            </div>
            <div className="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
              1,014 clicks (32.9%)
            </div>
          </div>

          <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
            <div className="text-[12px] font-medium text-text-secondary">
              Top referrer
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <DomainBadge domain="github.com" />
              <span className="font-mono text-[17px] font-semibold text-text-primary">
                github.com
              </span>
            </div>
            <div className="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
              821 clicks (26.6%)
            </div>
          </div>
        </div>

        <div className="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-text-primary">
                Global clicks per day
              </h2>
              <p className="text-[12px] text-text-secondary mt-0.5">
                Aggregate redirect throughput on {host}
              </p>
            </div>
            <span className="font-mono text-[12px] text-text-secondary">
              p99 redirect: 4.2ms
            </span>
          </div>
          <ClicksAreaChart points={series} height={235} />
        </div>

        <div className="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
            <div>
              <h2 className="text-[14px] font-semibold text-text-primary">
                Top 5 links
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
                  <th className="py-2.5 pl-3 pr-5 text-right">Clicks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border text-[13px]">
                {topFive.map((lnk, idx) => (
                  <tr
                    key={lnk.id}
                    onClick={() => open(lnk.code)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") open(lnk.code);
                    }}
                    tabIndex={0}
                    className="hover:bg-app-surface-secondary/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3 pl-5 pr-3 font-mono text-[12px] text-text-secondary tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-accent whitespace-nowrap">
                      {host}/{lnk.code}
                    </td>
                    <td className="hidden md:table-cell py-3 px-3 max-w-[320px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <DomainBadge domain={lnk.domain} />
                        <span className="font-mono text-[12px] text-text-secondary truncate">
                          {lnk.targetUrl}
                        </span>
                      </div>
                    </td>
                    <td className="hidden lg:table-cell py-3 px-3">
                      <Sparkline
                        data={lnk.sparkline}
                        muted={lnk.status === "expired"}
                      />
                    </td>
                    <td className="py-3 px-3">
                      <StatusPill
                        status={lnk.status}
                        label={
                          lnk.status === "active" ? "Active" : lnk.expiresLabel
                        }
                      />
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-text-primary tabular-nums">
                        {lnk.clicks.toLocaleString()}
                        <ArrowUpRight
                          size={13}
                          className="text-text-secondary"
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
