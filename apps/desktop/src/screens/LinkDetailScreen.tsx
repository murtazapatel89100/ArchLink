import { useNavigate, useParams } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { ClicksAreaChart, DevicesDonutChart } from "@/components/charts";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  SearchX,
  Share2,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "@/components/icons";
import {
  Button,
  ConfirmDialog,
  DomainBadge,
  FlagIcon,
  Modal,
  QrCodeCard,
  SegmentedControl,
  StatusPill,
} from "@/components/ui";
import { errorMessage, live } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { ShortLinkItem } from "@/lib/mock-data";
import { actions, activeProfile, findLinkByCode, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

type RangeKey = "7d" | "30d" | "90d" | "365d";

export interface LinkDetailScreenProps {
  /** Overrides the `:code` route param (Storybook). */
  code?: string;
}

export function LinkDetailScreen(props: LinkDetailScreenProps) {
  const params = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const code = () => props.code ?? params.code ?? "";
  const link = createMemo(() => findLinkByCode(code()));

  // Deep links to a code that isn't in the loaded page: fetch it (live only; 404 → "not found").
  createEffect(code, (c) => {
    if (live() && c && !findLinkByCode(c)) actions.ensureLink(c).catch(() => {});
  });

  return (
    <Show
      when={link()}
      keyed
      fallback={
        <div class="flex min-h-full flex-col items-center justify-center p-6 text-center">
          <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary text-text-secondary">
            <SearchX size={22} strokeWidth={1.5} />
          </div>
          <h2 class="text-[16px] font-semibold text-text-primary">Link not found</h2>
          <p class="mt-1 max-w-sm text-[13px] text-text-secondary">
            <span class="font-mono text-accent">/{code()}</span> doesn't exist on{" "}
            {activeProfile().host} or was deleted.
          </p>
          <div class="mt-5">
            <Button
              variant="secondary"
              leftIcon={<ArrowLeft size={15} strokeWidth={1.5} />}
              onClick={() => navigate("/links")}
            >
              Back to links
            </Button>
          </div>
        </div>
      }
    >
      {(found) => <LinkDetailView link={found} />}
    </Show>
  );
}

function Card(props: { class?: string; children: JSX.Element }) {
  return (
    <div
      class={cn(
        "rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}

function LinkDetailView(props: { link: ShortLinkItem }) {
  const navigate = useNavigate();
  const [range, setRange] = createSignal<RangeKey>("30d");
  const [copied, setCopied] = createSignal(false);
  const [qrOpen, setQrOpen] = createSignal(false);
  const [deleteOpen, setDeleteOpen] = createSignal(false);

  const link = () => props.link;
  const fullShortUrl = () => `${activeProfile().host}/${link().code}`;

  const RANGE_DAYS: Record<RangeKey, number> = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };

  // Live: fetch real stats for the selected range. The API returns exactly that window.
  createEffect(range, (r) => {
    if (!live()) return;
    actions
      .loadLinkStats(link().code, RANGE_DAYS[r])
      .catch((err) => pushToast(errorMessage(err), "error"));
  });

  const rangeSeries = createMemo(() => {
    const series = link().dailySeries;
    if (!series.length) return [];
    if (link().statsDays !== undefined) return series;
    switch (range()) {
      case "7d":
        return series.slice(-7);
      case "30d":
        return series;
      case "90d":
        return series.map((p, idx) => ({
          date: p.date,
          clicks: Math.round(p.clicks * (1.35 + (idx % 3) * 0.12)),
        }));
      default:
        return series.map((p, idx) => ({
          date: p.date,
          clicks: Math.round(p.clicks * (2.2 + (idx % 4) * 0.15)),
        }));
    }
  });

  const clicksInRange = createMemo(() => {
    if (link().clicks === 0) return 0;
    const sum = rangeSeries().reduce((acc, p) => acc + p.clicks, 0);
    return Math.min(sum, link().clicks);
  });

  const topCountry = () => link().countries[0];
  const topReferrer = () => link().referrers[0];

  const copyShortUrl = () => {
    void navigator.clipboard?.writeText(link().shortUrl ?? `https://${fullShortUrl()}`);
    setCopied(true);
    pushToast(`Copied ${fullShortUrl()}`, "success");
    setTimeout(() => setCopied(false), 1600);
  };

  const openTarget = () => window.open(link().targetUrl, "_blank", "noopener,noreferrer");

  return (
    <div class="flex flex-col min-h-full">
      {/* Sticky header */}
      <div class="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2.5">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/links")}
            class="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-app-border bg-app-surface-secondary text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
            aria-label="Back to links"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>

          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-[17px] font-semibold text-accent">{fullShortUrl()}</span>
              <button
                type="button"
                onClick={copyShortUrl}
                aria-label="Copy short URL"
                class="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
              >
                <Show when={copied()} fallback={<Copy size={13} strokeWidth={1.5} />}>
                  <Check size={13} strokeWidth={2} class="text-success" />
                </Show>
              </button>
              <StatusPill
                status={link().status}
                label={link().status === "active" ? "Active" : link().expiresLabel}
              />
            </div>

            <a
              href={link().targetUrl}
              target="_blank"
              rel="noreferrer"
              class="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[12px] text-text-secondary hover:text-text-primary max-w-[460px] truncate"
            >
              <span class="truncate">{link().targetUrl}</span>
              <ExternalLink size={12} strokeWidth={1.5} class="shrink-0" />
            </a>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          {/* Quick switcher between links (keeps the design's inspect selector) */}
          <select
            aria-label="Switch inspected link"
            value={link().code}
            onChange={(e) => navigate(`/links/${e.currentTarget.value}`)}
            class="h-8 rounded-[8px] border border-app-border bg-app-surface-secondary px-2.5 font-mono text-[12px] text-text-secondary focus:border-accent focus:outline-none"
          >
            <For each={state.links}>
              {(item) => (
                <option value={item.code}>
                  /{item.code} ({item.clicks === 0 ? "0 clicks" : item.status})
                </option>
              )}
            </For>
          </select>

          <Button
            size="sm"
            variant="secondary"
            leftIcon={<QrCode size={14} strokeWidth={1.5} />}
            onClick={() => setQrOpen(true)}
          >
            QR
          </Button>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ExternalLink size={14} strokeWidth={1.5} />}
            onClick={openTarget}
          >
            Open
          </Button>
          <Button
            size="sm"
            variant="danger"
            leftIcon={<Trash2 size={14} strokeWidth={1.5} />}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      <div class="w-full max-w-[1200px] mx-auto p-6 space-y-5">
        {/* Expired link banner (amber) */}
        <Show when={link().status === "expired"}>
          <div
            role="status"
            class="flex items-center gap-3 rounded-[12px] border border-warning/35 bg-warning/10 px-4 py-3 text-[13px] text-warning"
          >
            <AlertTriangle size={17} strokeWidth={1.75} class="shrink-0" />
            <span>
              This link expired on{" "}
              <strong class="font-semibold">{link().expiredDateText || "12 Jan 2027"}</strong>.
              Visitors get a 410 page.
            </span>
          </div>
        </Show>

        {/* Range bar */}
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="text-[12px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
            Click Analytics
          </div>
          <SegmentedControl<RangeKey>
            size="sm"
            value={range()}
            onChange={setRange}
            options={[
              { value: "7d", label: "7d" },
              { value: "30d", label: "30d" },
              { value: "90d", label: "90d" },
              { value: "365d", label: "365d" },
            ]}
          />
        </div>

        <Show
          when={link().clicks > 0}
          fallback={
            /* EMPTY ANALYTICS STATE */
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div class="lg:col-span-2 flex flex-col items-center justify-center rounded-[12px] border border-app-border bg-app-surface px-6 py-16 text-center">
                <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary text-accent">
                  <Share2 size={22} strokeWidth={1.5} />
                </div>
                <h2 class="text-[16px] font-semibold text-text-primary">
                  No clicks yet — share your link
                </h2>
                <p class="mt-1 max-w-sm text-[13px] text-text-secondary">
                  Analytics populate automatically as soon as visitors open{" "}
                  <span class="font-mono text-accent">{fullShortUrl()}</span>.
                </p>
                <div class="mt-5 flex items-center gap-2">
                  <Button variant="primary" leftIcon={<Copy size={15} />} onClick={copyShortUrl}>
                    Copy link
                  </Button>
                  <Button
                    variant="secondary"
                    leftIcon={<QrCode size={15} />}
                    onClick={() => setQrOpen(true)}
                  >
                    Show QR code
                  </Button>
                </div>
              </div>

              <Card>
                <h3 class="text-[14px] font-semibold text-text-primary mb-4">Link metadata</h3>
                <dl class="space-y-3 text-[13px]">
                  <div class="flex items-center justify-between gap-2">
                    <dt class="text-text-secondary">Created</dt>
                    <dd class="font-mono text-[12px] text-text-primary">{link().createdAt}</dd>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <dt class="text-text-secondary">Expires</dt>
                    <dd class="font-mono text-[12px] text-text-primary">{link().expiresLabel}</dd>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <dt class="text-text-secondary">Created by</dt>
                    <dd class="font-mono text-[12px] text-text-primary">{link().createdBy}</dd>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <dt class="text-text-secondary">Code type</dt>
                    <dd class="rounded-full border border-app-border bg-app-surface-secondary px-2 py-0.5 text-[11px] font-medium text-text-primary">
                      {link().isCustomAlias ? "Custom alias" : "Generated"}
                    </dd>
                  </div>
                </dl>
              </Card>
            </div>
          }
        >
          {/* 4 Stat Cards */}
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <div class="text-[12px] font-medium text-text-secondary">Total clicks</div>
              <div class="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
                {link().clicks.toLocaleString()}
              </div>
              <div class="mt-1 text-[11px] text-text-secondary">All-time redirects</div>
            </Card>

            <Card>
              <div class="flex items-center justify-between">
                <span class="text-[12px] font-medium text-text-secondary">Clicks in {range()}</span>
                <span
                  class={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums",
                    link().rangeDeltaPct >= 0
                      ? "bg-success/12 text-success"
                      : "bg-error/12 text-error",
                  )}
                >
                  <Show when={link().rangeDeltaPct >= 0} fallback={<TrendingDown size={11} />}>
                    <TrendingUp size={11} />
                  </Show>
                  {link().rangeDeltaPct >= 0
                    ? `+${link().rangeDeltaPct}%`
                    : `${link().rangeDeltaPct}%`}
                </span>
              </div>
              <div class="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
                {clicksInRange().toLocaleString()}
              </div>
              <div class="mt-1 text-[11px] text-text-secondary">vs. previous {range()}</div>
            </Card>

            <Card>
              <div class="text-[12px] font-medium text-text-secondary">Top country</div>
              <div class="mt-2.5 flex items-center gap-2.5">
                <Show when={topCountry()}>{(c) => <FlagIcon code={c().code} />}</Show>
                <span class="text-[20px] font-semibold text-text-primary truncate">
                  {topCountry()?.name || "—"}
                </span>
              </div>
              <div class="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
                <Show when={topCountry()} fallback="No geo data">
                  {(c) => (
                    <>
                      {c().clicks.toLocaleString()} clicks ({c().percentage}%)
                    </>
                  )}
                </Show>
              </div>
            </Card>

            <Card>
              <div class="text-[12px] font-medium text-text-secondary">Top referrer</div>
              <div class="mt-2.5 flex items-center gap-2 min-w-0">
                <Show when={topReferrer()}>{(r) => <DomainBadge domain={r().source} />}</Show>
                <span class="font-mono text-[17px] font-semibold text-text-primary truncate">
                  {topReferrer()?.source || "direct"}
                </span>
              </div>
              <div class="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
                <Show when={topReferrer()} fallback="—">
                  {(r) => (
                    <>
                      {r().clicks.toLocaleString()} clicks ({r().percentage}%)
                    </>
                  )}
                </Show>
              </div>
            </Card>
          </div>

          {/* Large Area Chart: Clicks per day */}
          <Card>
            <div class="flex items-center justify-between mb-4">
              <div>
                <h2 class="text-[14px] font-semibold text-text-primary">Clicks per day</h2>
                <p class="text-[12px] text-text-secondary mt-0.5">
                  Daily redirect volume across {range()} window
                </p>
              </div>
              <span class="font-mono text-[12px] text-accent">UTC</span>
            </div>
            <ClicksAreaChart points={rangeSeries()} height={225} />
          </Card>

          {/* Two-column grid: Top countries, Devices, Top referrers, Meta card */}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 class="text-[14px] font-semibold text-text-primary mb-4">Top countries</h3>
              <div class="space-y-3">
                <For each={link().countries}>
                  {(c) => (
                    <div class="space-y-1.5">
                      <div class="flex items-center justify-between text-[13px]">
                        <div class="flex items-center gap-2">
                          <FlagIcon code={c.code} />
                          <span class="text-text-primary">{c.name}</span>
                        </div>
                        <div class="font-mono text-[12px] tabular-nums">
                          <span class="text-text-primary">{c.clicks.toLocaleString()}</span>
                          <span class="ml-2 text-text-secondary">{c.percentage.toFixed(0)}%</span>
                        </div>
                      </div>
                      <div class="h-1.5 w-full rounded-full bg-app-surface-secondary overflow-hidden">
                        <div
                          style={{ width: `${c.percentage}%` }}
                          class="h-full rounded-full bg-accent transition-all duration-300"
                        />
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Card>

            <Card>
              <h3 class="text-[14px] font-semibold text-text-primary mb-4">Devices</h3>
              <DevicesDonutChart devices={link().devices} />
            </Card>

            <Card>
              <h3 class="text-[14px] font-semibold text-text-primary mb-4">Top referrers</h3>
              <div class="space-y-2.5">
                <For each={link().referrers}>
                  {(ref) => (
                    <div class="flex items-center justify-between rounded-[8px] border border-app-border/60 bg-app-bg/40 px-3 py-2">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <DomainBadge domain={ref.source} />
                        <span class="font-mono text-[13px] text-text-primary truncate">
                          {ref.source}
                        </span>
                      </div>
                      <div class="flex items-center gap-3 font-mono text-[12px] tabular-nums shrink-0">
                        <span class="text-text-primary">{ref.clicks.toLocaleString()}</span>
                        <span class="w-10 text-right text-text-secondary">
                          {ref.percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Card>

            <Card>
              <h3 class="text-[14px] font-semibold text-text-primary mb-4">Link metadata</h3>
              <dl class="divide-y divide-app-border text-[13px]">
                <div class="flex items-center justify-between py-2.5">
                  <dt class="text-text-secondary">Created</dt>
                  <dd class="font-mono text-[12px] text-text-primary">{link().createdAt}</dd>
                </div>
                <div class="flex items-center justify-between py-2.5">
                  <dt class="text-text-secondary">Expires</dt>
                  <dd class="font-mono text-[12px] text-text-primary">
                    {link().expiredDateText
                      ? `Expired (${link().expiredDateText})`
                      : link().expiresLabel}
                  </dd>
                </div>
                <div class="flex items-center justify-between py-2.5">
                  <dt class="text-text-secondary">Created by</dt>
                  <dd class="font-mono text-[12px] text-text-primary">{link().createdBy}</dd>
                </div>
                <div class="flex items-center justify-between py-2.5">
                  <dt class="text-text-secondary">Code type</dt>
                  <dd>
                    <span class="rounded-full border border-app-border bg-app-surface-secondary px-2.5 py-0.5 text-[11px] font-medium text-text-primary">
                      {link().isCustomAlias ? "Custom alias" : "Generated"}
                    </span>
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        </Show>
      </div>

      <Modal
        open={qrOpen()}
        onClose={() => setQrOpen(false)}
        title="QR Code"
        subtitle={link().targetUrl}
        maxWidth="max-w-[380px]"
      >
        <QrCodeCard shortUrl={fullShortUrl()} onCopy={copyShortUrl} />
      </Modal>

      <ConfirmDialog
        open={deleteOpen()}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          const deleted = fullShortUrl();
          actions
            .deleteLinkAsync(link().code)
            .then(() => {
              pushToast(`Deleted ${deleted}`, "info");
              navigate("/links");
            })
            .catch((err) => pushToast(errorMessage(err), "error"));
        }}
        title="Delete short link?"
        description={`Permanently delete ${fullShortUrl()} and its ${link().clicks.toLocaleString()} recorded click events?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
