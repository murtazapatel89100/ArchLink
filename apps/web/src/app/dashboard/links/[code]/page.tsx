"use client";

import { useParams, useRouter } from "next/navigation";
import { type ReactNode, useState, useSyncExternalStore } from "react";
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
import { cn } from "@/lib/cn";
import type { ShortLinkItem } from "@/lib/mock-data";
import { site } from "@/lib/site";
import { actions, findLink, useLinks } from "@/lib/store";
import { pushToast } from "@/lib/toast";

type RangeKey = "7d" | "30d" | "90d" | "365d";

const subscribeNoop = () => () => {};
/** True once the client has hydrated (stored links are only known in the browser). */
function useHydrated() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

export default function LinkDetailPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const links = useLinks();
  const hydrated = useHydrated();
  const code = decodeURIComponent(params.code ?? "");
  const link = findLink(links, code);

  if (link) return <LinkDetailView key={link.id} link={link} links={links} />;
  // Until hydration, links created in this browser aren't loaded yet — don't flash "not found".
  if (!hydrated) return null;

  return (
    <div className="flex min-h-full flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary text-text-secondary">
        <SearchX size={22} strokeWidth={1.5} />
      </div>
      <h1 className="text-[16px] font-semibold text-text-primary">
        Link not found
      </h1>
      <p className="mt-1 max-w-sm text-[13px] text-text-secondary">
        <span className="font-mono text-accent">/{code}</span> doesn't exist on{" "}
        {site.shortHost} or was deleted.
      </p>
      <div className="mt-5">
        <Button
          variant="secondary"
          leftIcon={<ArrowLeft size={15} strokeWidth={1.5} />}
          onClick={() => router.push("/dashboard")}
        >
          Back to links
        </Button>
      </div>
    </div>
  );
}

function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover",
        className,
      )}
    >
      {children}
    </div>
  );
}

function rangeSeriesFor(link: ShortLinkItem, range: RangeKey) {
  const series = link.dailySeries;
  if (!series.length) return [];
  switch (range) {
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
}

function LinkDetailView({
  link,
  links,
}: {
  link: ShortLinkItem;
  links: ShortLinkItem[];
}) {
  const router = useRouter();
  const [range, setRange] = useState<RangeKey>("30d");
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const fullShortUrl = `${site.shortHost}/${link.code}`;
  const rangeSeries = rangeSeriesFor(link, range);
  const clicksInRange =
    link.clicks === 0
      ? 0
      : Math.min(
          rangeSeries.reduce((acc, p) => acc + p.clicks, 0),
          link.clicks,
        );
  const topCountry = link.countries[0];
  const topReferrer = link.referrers[0];

  const copyShortUrl = () => {
    void navigator.clipboard?.writeText(`https://${fullShortUrl}`);
    setCopied(true);
    pushToast(`Copied ${fullShortUrl}`, "success");
    setTimeout(() => setCopied(false), 1600);
  };

  const openTarget = () =>
    window.open(link.targetUrl, "_blank", "noopener,noreferrer");

  const metadata = (
    <>
      <div className="flex items-center justify-between gap-2 py-2.5">
        <dt className="text-text-secondary">Created</dt>
        <dd className="font-mono text-[12px] text-text-primary">
          {link.createdAt}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-2 py-2.5">
        <dt className="text-text-secondary">Expires</dt>
        <dd className="font-mono text-[12px] text-text-primary">
          {link.expiredDateText
            ? `Expired (${link.expiredDateText})`
            : link.expiresLabel}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-2 py-2.5">
        <dt className="text-text-secondary">Created by</dt>
        <dd className="font-mono text-[12px] text-text-primary truncate">
          {link.createdBy}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-2 py-2.5">
        <dt className="text-text-secondary">Code type</dt>
        <dd>
          <span className="rounded-full border border-app-border bg-app-surface-secondary px-2.5 py-0.5 text-[11px] font-medium text-text-primary">
            {link.isCustomAlias ? "Custom alias" : "Generated"}
          </span>
        </dd>
      </div>
    </>
  );

  return (
    <div className="flex flex-col min-h-full">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 px-4 sm:px-6 min-h-[56px] py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-app-border bg-app-surface-secondary text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
            aria-label="Back to links"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-[17px] font-semibold text-accent break-all">
                {fullShortUrl}
              </h1>
              <button
                type="button"
                onClick={copyShortUrl}
                aria-label="Copy short URL"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check size={13} strokeWidth={2} className="text-success" />
                ) : (
                  <Copy size={13} strokeWidth={1.5} />
                )}
              </button>
              <StatusPill
                status={link.status}
                label={link.status === "active" ? "Active" : link.expiresLabel}
              />
            </div>

            <a
              href={link.targetUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 flex items-center gap-1.5 font-mono text-[12px] text-text-secondary hover:text-text-primary max-w-[460px]"
            >
              <span className="truncate">{link.targetUrl}</span>
              <ExternalLink size={12} strokeWidth={1.5} className="shrink-0" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Switch inspected link"
            value={link.code}
            onChange={(e) =>
              router.push(`/dashboard/links/${e.currentTarget.value}`)
            }
            className="h-8 max-w-[200px] rounded-[8px] border border-app-border bg-app-surface-secondary px-2.5 font-mono text-[12px] text-text-secondary focus:border-accent focus:outline-none"
          >
            {links.map((item) => (
              <option key={item.id} value={item.code}>
                /{item.code} ({item.clicks === 0 ? "0 clicks" : item.status})
              </option>
            ))}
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

      <div className="w-full max-w-[1200px] mx-auto p-4 sm:p-6 space-y-5">
        {link.status === "expired" && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-[12px] border border-warning/35 bg-warning/10 px-4 py-3 text-[13px] text-warning"
          >
            <AlertTriangle size={17} strokeWidth={1.75} className="shrink-0" />
            <span>
              This link expired on{" "}
              <strong className="font-semibold">
                {link.expiredDateText || "12 Jan 2027"}
              </strong>
              . Visitors get a 410 page.
            </span>
          </div>
        )}

        {/* Range bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
            Click Analytics
          </h2>
          <SegmentedControl<RangeKey>
            size="sm"
            value={range}
            onChange={setRange}
            options={[
              { value: "7d", label: "7d" },
              { value: "30d", label: "30d" },
              { value: "90d", label: "90d" },
              { value: "365d", label: "365d" },
            ]}
          />
        </div>

        {link.clicks > 0 ? (
          <>
            {/* 4 Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <div className="text-[12px] font-medium text-text-secondary">
                  Total clicks
                </div>
                <div className="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
                  {link.clicks.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-text-secondary">
                  All-time redirects
                </div>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-text-secondary">
                    Clicks in {range}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums",
                      link.rangeDeltaPct >= 0
                        ? "bg-success/12 text-success"
                        : "bg-error/12 text-error",
                    )}
                  >
                    {link.rangeDeltaPct >= 0 ? (
                      <TrendingUp size={11} />
                    ) : (
                      <TrendingDown size={11} />
                    )}
                    {link.rangeDeltaPct >= 0
                      ? `+${link.rangeDeltaPct}%`
                      : `${link.rangeDeltaPct}%`}
                  </span>
                </div>
                <div className="mt-2 font-mono text-[30px] leading-tight font-semibold text-text-primary tabular-nums">
                  {clicksInRange.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-text-secondary">
                  vs. previous {range}
                </div>
              </Card>

              <Card>
                <div className="text-[12px] font-medium text-text-secondary">
                  Top country
                </div>
                <div className="mt-2.5 flex items-center gap-2.5">
                  {topCountry && <FlagIcon code={topCountry.code} />}
                  <span className="text-[20px] font-semibold text-text-primary truncate">
                    {topCountry?.name || "—"}
                  </span>
                </div>
                <div className="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
                  {topCountry
                    ? `${topCountry.clicks.toLocaleString()} clicks (${topCountry.percentage}%)`
                    : "No geo data"}
                </div>
              </Card>

              <Card>
                <div className="text-[12px] font-medium text-text-secondary">
                  Top referrer
                </div>
                <div className="mt-2.5 flex items-center gap-2 min-w-0">
                  {topReferrer && <DomainBadge domain={topReferrer.source} />}
                  <span className="font-mono text-[17px] font-semibold text-text-primary truncate">
                    {topReferrer?.source || "direct"}
                  </span>
                </div>
                <div className="mt-2 font-mono text-[11px] text-text-secondary tabular-nums">
                  {topReferrer
                    ? `${topReferrer.clicks.toLocaleString()} clicks (${topReferrer.percentage}%)`
                    : "—"}
                </div>
              </Card>
            </div>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[14px] font-semibold text-text-primary">
                    Clicks per day
                  </h3>
                  <p className="text-[12px] text-text-secondary mt-0.5">
                    Daily redirect volume across {range} window
                  </p>
                </div>
                <span className="font-mono text-[12px] text-accent">UTC</span>
              </div>
              <ClicksAreaChart points={rangeSeries} height={225} />
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card>
                <h3 className="text-[14px] font-semibold text-text-primary mb-4">
                  Top countries
                </h3>
                <div className="space-y-3">
                  {link.countries.map((c) => (
                    <div key={c.code} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <div className="flex items-center gap-2">
                          <FlagIcon code={c.code} />
                          <span className="text-text-primary">{c.name}</span>
                        </div>
                        <div className="font-mono text-[12px] tabular-nums">
                          <span className="text-text-primary">
                            {c.clicks.toLocaleString()}
                          </span>
                          <span className="ml-2 text-text-secondary">
                            {c.percentage.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-app-surface-secondary overflow-hidden">
                        <div
                          style={{ width: `${c.percentage}%` }}
                          className="h-full rounded-full bg-accent transition-all duration-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <h3 className="text-[14px] font-semibold text-text-primary mb-4">
                  Devices
                </h3>
                <DevicesDonutChart devices={link.devices} />
              </Card>

              <Card>
                <h3 className="text-[14px] font-semibold text-text-primary mb-4">
                  Top referrers
                </h3>
                <div className="space-y-2.5">
                  {link.referrers.map((ref) => (
                    <div
                      key={ref.source}
                      className="flex items-center justify-between rounded-[8px] border border-app-border/60 bg-app-bg/40 px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DomainBadge domain={ref.source} />
                        <span className="font-mono text-[13px] text-text-primary truncate">
                          {ref.source}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[12px] tabular-nums shrink-0">
                        <span className="text-text-primary">
                          {ref.clicks.toLocaleString()}
                        </span>
                        <span className="w-10 text-right text-text-secondary">
                          {ref.percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <h3 className="text-[14px] font-semibold text-text-primary mb-4">
                  Link metadata
                </h3>
                <dl className="divide-y divide-app-border text-[13px]">
                  {metadata}
                </dl>
              </Card>
            </div>
          </>
        ) : (
          /* EMPTY ANALYTICS STATE */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 flex flex-col items-center justify-center rounded-[12px] border border-app-border bg-app-surface px-6 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary text-accent">
                <Share2 size={22} strokeWidth={1.5} />
              </div>
              <h3 className="text-[16px] font-semibold text-text-primary">
                No clicks yet — share your link
              </h3>
              <p className="mt-1 max-w-sm text-[13px] text-text-secondary">
                Analytics populate automatically as soon as visitors open{" "}
                <span className="font-mono text-accent">{fullShortUrl}</span>.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="primary"
                  leftIcon={<Copy size={15} />}
                  onClick={copyShortUrl}
                >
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
              <h3 className="text-[14px] font-semibold text-text-primary mb-2">
                Link metadata
              </h3>
              <dl className="divide-y divide-app-border text-[13px]">
                {metadata}
              </dl>
            </Card>
          </div>
        )}
      </div>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="QR Code"
        subtitle={link.targetUrl}
        maxWidth="max-w-[380px]"
      >
        <QrCodeCard shortUrl={fullShortUrl} onCopy={copyShortUrl} />
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          actions.deleteLink(link.id);
          pushToast(`Deleted ${fullShortUrl}`, "info");
          router.push("/dashboard");
        }}
        title="Delete short link?"
        description={`Permanently delete ${fullShortUrl} and its ${link.clicks.toLocaleString()} recorded click events?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
