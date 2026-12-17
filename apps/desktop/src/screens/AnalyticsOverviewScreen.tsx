import { useNavigate } from "@solidjs/router";
import { createEffect, createSignal, For, Show } from "solid-js";
import { ClicksAreaChart, Sparkline } from "@/components/charts";
import { ArrowUpRight, TrendingUp } from "@/components/icons";
import { DomainBadge, FlagIcon, SegmentedControl, StatusPill } from "@/components/ui";
import { errorMessage, live } from "@/lib/api";
import { GLOBAL_DAILY_CLICKS } from "@/lib/mock-data";
import { actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

type Range = "7d" | "30d" | "90d";

export function AnalyticsOverviewScreen() {
  const navigate = useNavigate();
  const [range, setRange] = createSignal<Range>("30d");

  const host = () => activeProfile().host;
  const totalClicks = () => state.links.reduce((sum, l) => sum + l.clicks, 0);
  const topFive = () => [...state.links].sort((a, b) => b.clicks - a.clicks).slice(0, 5);
  const series = () => {
    if (live()) return state.overview?.series ?? [];
    return range() === "7d" ? GLOBAL_DAILY_CLICKS.slice(-7) : GLOBAL_DAILY_CLICKS;
  };

  // Live: the overview endpoint returns the selected window.
  createEffect(range, (r) => {
    if (!live()) return;
    actions
      .refreshOverview(Number.parseInt(r, 10))
      .catch((err) => pushToast(errorMessage(err), "error"));
  });

  return (
    <div class="flex flex-col min-h-full">
      <div class="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2">
        <h1 class="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
          Analytics
        </h1>
        <SegmentedControl
          size="sm"
          value={range()}
          onChange={setRange}
          options={[
            { value: "7d", label: "7d" },
            { value: "30d", label: "30d" },
            { value: "90d", label: "90d" },
          ]}
        />
      </div>

      <div class="w-full max-w-[1200px] mx-auto p-6 space-y-5">
        {/* Top summary cards */}
        <Show when={!live()} fallback={<LiveSummary range={range()} />}>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
              <div class="flex items-center justify-between">
                <span class="text-[12px] font-medium text-text-secondary">
                  Total clicks (all links)
                </span>
                <span class="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 font-mono text-[11px] text-success">
                  <TrendingUp size={11} /> +21.8%
                </span>
              </div>
              <div class="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
                {totalClicks().toLocaleString()}
              </div>
              <div class="mt-1 text-[11px] text-text-secondary">Across 137 short links</div>
            </div>

            <div class="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
              <div class="text-[12px] font-medium text-text-secondary">
                Links created this month
              </div>
              <div class="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
                28
              </div>
              <div class="mt-1 text-[11px] text-text-secondary">
                19 generated · 9 custom aliases
              </div>
            </div>

            <div class="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
              <div class="text-[12px] font-medium text-text-secondary">Top country</div>
              <div class="mt-2.5 flex items-center gap-2.5">
                <FlagIcon code="IN" />
                <span class="text-[20px] font-semibold text-text-primary">India</span>
              </div>
              <div class="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
                1,014 clicks (32.9%)
              </div>
            </div>

            <div class="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
              <div class="text-[12px] font-medium text-text-secondary">Top referrer</div>
              <div class="mt-2.5 flex items-center gap-2">
                <DomainBadge domain="github.com" />
                <span class="font-mono text-[17px] font-semibold text-text-primary">
                  github.com
                </span>
              </div>
              <div class="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
                821 clicks (26.6%)
              </div>
            </div>
          </div>
        </Show>

        {/* Global clicks-per-day chart */}
        <div class="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-[14px] font-semibold text-text-primary">Global clicks per day</h2>
              <p class="text-[12px] text-text-secondary mt-0.5">
                Aggregate redirect throughput on {host()}
              </p>
            </div>
            <Show when={!live()}>
              <span class="font-mono text-[12px] text-text-secondary">p99 redirect: 4.2ms</span>
            </Show>
          </div>
          <ClicksAreaChart points={series()} height={235} />
        </div>

        {/* Top 5 links table */}
        <div class="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
          <div class="flex items-center justify-between border-b border-app-border px-5 py-4">
            <div>
              <h2 class="text-[14px] font-semibold text-text-primary">Top 5 links</h2>
              <p class="text-[12px] text-text-secondary mt-0.5">
                Click a row to inspect per-link geographic and device analytics
              </p>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-app-border bg-app-bg/35 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                  <th class="py-2.5 pl-5 pr-3">Rank</th>
                  <th class="py-2.5 px-3">Short Link</th>
                  <th class="py-2.5 px-3">Destination</th>
                  <th class="py-2.5 px-3">14d Trend</th>
                  <th class="py-2.5 px-3">Status</th>
                  <th class="py-2.5 pl-3 pr-5 text-right">Clicks</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-app-border text-[13px]">
                <For each={topFive()}>
                  {(lnk, idx) => (
                    <tr
                      onClick={() => navigate(`/links/${lnk.code}`)}
                      class="hover:bg-app-surface-secondary/60 transition-colors cursor-pointer"
                    >
                      <td class="py-3 pl-5 pr-3 font-mono text-[12px] text-text-secondary tabular-nums">
                        #{idx() + 1}
                      </td>
                      <td class="py-3 px-3 font-mono font-medium text-accent whitespace-nowrap">
                        {host()}/{lnk.code}
                      </td>
                      <td class="py-3 px-3 max-w-[320px]">
                        <div class="flex items-center gap-2 min-w-0">
                          <DomainBadge domain={lnk.domain} />
                          <span class="font-mono text-[12px] text-text-secondary truncate">
                            {lnk.targetUrl}
                          </span>
                        </div>
                      </td>
                      <td class="py-3 px-3">
                        <Sparkline data={lnk.sparkline} muted={lnk.status === "expired"} />
                      </td>
                      <td class="py-3 px-3">
                        <StatusPill
                          status={lnk.status}
                          label={lnk.status === "active" ? "Active" : lnk.expiresLabel}
                        />
                      </td>
                      <td class="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <span class="inline-flex items-center gap-1.5 font-mono font-semibold text-text-primary tabular-nums">
                          {lnk.clicks.toLocaleString()}
                          <ArrowUpRight size={13} class="text-text-secondary" />
                        </span>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Summary cards from the real overview endpoint and the loaded links. */
function LiveSummary(props: { range: Range }) {
  const activeLinks = () => state.links.filter((l) => l.status !== "expired").length;
  const customAliases = () => state.links.filter((l) => l.isCustomAlias).length;
  const cards = () => [
    {
      label: "Total clicks (all links)",
      value: state.overview?.totalClicks ?? 0,
      hint: `Across ${state.overview?.links ?? state.links.length} short links`,
    },
    {
      label: `Clicks in the last ${props.range}`,
      value: state.overview?.clicksInRange ?? 0,
      hint: `${state.overview?.series.length ?? 0} days of data`,
    },
    {
      label: "Active links",
      value: activeLinks(),
      hint: `${state.links.length - activeLinks()} expired`,
    },
    {
      label: "Custom aliases",
      value: customAliases(),
      hint: `${state.links.length - customAliases()} generated codes`,
    },
  ];
  return (
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <For each={cards()}>
        {(card) => (
          <div class="rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover">
            <div class="text-[12px] font-medium text-text-secondary">{card.label}</div>
            <div class="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
              {card.value.toLocaleString()}
            </div>
            <div class="mt-1 text-[11px] text-text-secondary">{card.hint}</div>
          </div>
        )}
      </For>
    </div>
  );
}

export default AnalyticsOverviewScreen;
