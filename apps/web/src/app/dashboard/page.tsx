"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, useState } from "react";
import { Sparkline } from "@/components/charts";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Link2,
  Plus,
  QrCode,
  Search,
  Trash2,
} from "@/components/icons";
import {
  buttonClasses,
  Checkbox,
  ConfirmDialog,
  DomainBadge,
  IconButton,
  Kbd,
  Modal,
  QrCodeCard,
  SegmentedControl,
  StatusPill,
} from "@/components/ui";
import { deleteLink } from "@/lib/actions";
import { linksCache, useLinks } from "@/lib/client-data";
import { cn } from "@/lib/cn";
import { pushToast } from "@/lib/toast";
import type { ShortLinkItem } from "@/lib/view";

type Filter = "all" | "active" | "expired";

export default function LinksPage() {
  const router = useRouter();
  const linksState = useLinks();
  const links = linksState.data ?? [];
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrModalLink, setQrModalLink] = useState<ShortLinkItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShortLinkItem | null>(null);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(0);
  const q = search.trim().toLowerCase();
  const filtered = links.filter((item) => {
    if (filter === "active" && item.status === "expired") return false;
    if (filter === "expired" && item.status !== "expired") return false;
    if (!q) return true;
    return (
      item.code.toLowerCase().includes(q) ||
      item.targetUrl.toLowerCase().includes(q)
    );
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = filtered.slice(current * pageSize, (current + 1) * pageSize);
  const counts = {
    all: links.length,
    active: links.filter((l) => l.status !== "expired").length,
    expired: links.filter((l) => l.status === "expired").length,
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = (item: ShortLinkItem, e?: MouseEvent) => {
    e?.stopPropagation();
    void navigator.clipboard?.writeText(item.shortUrl);
    setCopiedId(item.id);
    pushToast(`Copied ${item.shortDisplay} to clipboard`, "success");
    setTimeout(() => setCopiedId(null), 1500);
  };

  const openTarget = (url: string) =>
    window.open(url, "_blank", "noopener,noreferrer");
  const openDetail = (code: string) => router.push(`/dashboard/links/${code}`);

  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-4 sm:px-6 min-h-[56px] py-2">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
            Links
          </h1>
          <span className="rounded-full border border-app-border bg-app-surface-secondary px-2.5 py-0.5 font-mono text-[12px] font-medium text-text-secondary tabular-nums">
            {links.length}
          </span>
        </div>

        <Link href="/dashboard/new" className={buttonClasses("primary", "md")}>
          <Plus size={16} strokeWidth={2.2} />
          New link
          <kbd className="ml-0.5 hidden rounded bg-black/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#04141A] sm:inline">
            N
          </kbd>
        </Link>
      </div>

      <div className="w-full max-w-[1200px] mx-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 sm:max-w-[360px]">
            <Search
              size={15}
              strokeWidth={1.5}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.currentTarget.value);
                setPage(0);
              }}
              placeholder="Filter by code or URL…"
              aria-label="Filter links by code or URL"
              className="h-9 w-full rounded-[8px] border border-app-border bg-app-surface pl-9 pr-3 text-[13px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <SegmentedControl<Filter>
            size="sm"
            value={filter}
            onChange={(next) => {
              setFilter(next);
              setPage(0);
            }}
            options={[
              { value: "all", label: "All", count: counts.all },
              { value: "active", label: "Active", count: counts.active },
              { value: "expired", label: "Expired", count: counts.expired },
            ]}
          />
        </div>

        {linksState.error && !linksState.data ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-[12px] border border-app-border bg-app-surface px-6 py-12 text-center text-[13px] text-text-secondary"
          >
            <p>Couldn't load your links: {linksState.error.detail}</p>
            <button
              type="button"
              onClick={() => void linksCache.refresh()}
              className={buttonClasses("secondary", "sm")}
            >
              Try again
            </button>
          </div>
        ) : !linksState.data ? (
          <div
            aria-busy="true"
            className="rounded-[12px] border border-app-border bg-app-surface px-6 py-16 text-center text-[13px] text-text-secondary"
          >
            Loading links…
          </div>
        ) : links.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[12px] border border-app-border bg-app-surface px-6 py-16 text-center">
            <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-[16px] border border-app-border bg-app-surface-secondary">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-[16px] opacity-25 blur-md brand-gradient"
              />
              <Link2
                size={26}
                strokeWidth={1.5}
                className="relative text-accent"
              />
            </div>
            <h2 className="text-[16px] font-semibold text-text-primary">
              No links yet
            </h2>
            <p className="mt-1 max-w-sm text-[13px] text-text-secondary">
              Create short links with real-time click, country, referrer, and
              device analytics.
            </p>
            <div className="mt-5">
              <Link
                href="/dashboard/new"
                className={buttonClasses("primary", "md")}
              >
                <Plus size={16} strokeWidth={2.2} />
                Shorten your first URL
              </Link>
            </div>
            <p className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[12px] text-text-secondary">
              <span>or press</span>
              <Kbd>N</Kbd>
              <span>anywhere in the dashboard</span>
            </p>
          </div>
        ) : (
          <div className="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-app-border text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary bg-app-bg/35">
                    <th className="w-10 py-3 pl-4 pr-2">
                      <Checkbox
                        checked={
                          visible.length > 0 &&
                          visible.every((i) => selectedIds.has(i.id))
                        }
                        onChange={(next) => {
                          if (next)
                            setSelectedIds(new Set(visible.map((i) => i.id)));
                          else setSelectedIds(new Set<string>());
                        }}
                      />
                    </th>
                    <th className="py-3 px-3">Short Link</th>
                    <th className="hidden md:table-cell py-3 px-3">
                      Target URL
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">
                      Clicks<span className="hidden xl:inline"> (14d)</span>
                    </th>
                    <th className="hidden xl:table-cell py-3 px-3">Created</th>
                    <th className="hidden sm:table-cell py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border text-[14px]">
                  {visible.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    return (
                      <tr
                        key={item.id}
                        onClick={() => openDetail(item.code)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") openDetail(item.code);
                        }}
                        tabIndex={0}
                        className={cn(
                          "group transition-colors duration-150 cursor-pointer",
                          isSelected
                            ? "bg-accent/10"
                            : "hover:bg-app-surface-secondary/55",
                        )}
                      >
                        <td
                          className="py-3 pl-4 pr-2"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isSelected}
                            onChange={() => toggleRow(item.id)}
                          />
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-mono text-[13px] font-medium text-accent">
                              /{item.code}
                            </span>
                            <button
                              type="button"
                              aria-label={`Copy ${item.shortDisplay}`}
                              title="Copy short URL"
                              onClick={(e) => handleCopy(item, e)}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
                            >
                              {copiedId === item.id ? (
                                <Check
                                  size={13}
                                  strokeWidth={2}
                                  className="text-success"
                                />
                              ) : (
                                <Copy size={13} strokeWidth={1.5} />
                              )}
                            </button>
                          </div>
                        </td>

                        <td className="hidden md:table-cell py-3 px-3 max-w-[150px] xl:max-w-[310px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <DomainBadge domain={item.domain} />
                            <span className="font-mono text-[12px] text-text-secondary truncate">
                              {item.targetUrl}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <span className="w-12 text-right font-mono text-[13px] font-medium text-text-primary tabular-nums">
                              {item.clicks.toLocaleString()}
                            </span>
                            <span className="hidden xl:inline-flex">
                              <Sparkline
                                data={item.sparkline}
                                muted={item.status === "expired"}
                              />
                            </span>
                          </div>
                        </td>

                        <td className="hidden xl:table-cell py-3 px-3 whitespace-nowrap text-[12px] text-text-secondary">
                          {item.createdRelative}
                        </td>

                        <td className="hidden sm:table-cell py-3 px-3 whitespace-nowrap">
                          <StatusPill
                            status={item.status}
                            label={
                              item.status === "active"
                                ? "Active"
                                : item.expiresLabel
                            }
                            isCustomAlias={item.isCustomAlias}
                            showAliasPill
                            aliasPillClassName="hidden xl:inline-flex"
                          />
                        </td>

                        <td
                          className="py-3 pl-3 pr-4 whitespace-nowrap text-right"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
                            <IconButton
                              size="sm"
                              label="Copy URL"
                              onClick={(e) => handleCopy(item, e)}
                            >
                              <Copy size={14} strokeWidth={1.5} />
                            </IconButton>
                            <IconButton
                              size="sm"
                              label="QR code"
                              onClick={() => setQrModalLink(item)}
                            >
                              <QrCode size={14} strokeWidth={1.5} />
                            </IconButton>
                            <span className="hidden sm:inline-flex">
                              <IconButton
                                size="sm"
                                label="Open target URL"
                                onClick={() => openTarget(item.targetUrl)}
                              >
                                <ExternalLink size={14} strokeWidth={1.5} />
                              </IconButton>
                            </span>
                            <IconButton
                              size="sm"
                              variant="danger"
                              label="Delete link"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 size={14} strokeWidth={1.5} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="px-6 py-10 text-center text-[13px] text-text-secondary">
                  No links match your filter.
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border bg-app-bg/30 px-4 py-2.5 text-[12px] text-text-secondary">
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums">
                  {filtered.length === 0 ? 0 : current * pageSize + 1}–
                  {Math.min((current + 1) * pageSize, filtered.length)} of{" "}
                  {filtered.length}
                </span>
                {selectedIds.size > 0 && (
                  <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">
                    {selectedIds.size} selected
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5">
                  <span>Rows</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.currentTarget.value));
                      setPage(0);
                    }}
                    className="rounded-[6px] border border-app-border bg-app-surface px-2 py-1 font-mono text-[12px] text-text-primary focus:border-accent focus:outline-none"
                  >
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
                <div className="flex items-center gap-1">
                  <IconButton
                    size="sm"
                    label="Previous page"
                    disabled={current === 0}
                    onClick={() => setPage(current - 1)}
                  >
                    <ChevronLeft size={15} strokeWidth={1.5} />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label="Next page"
                    disabled={current >= pageCount - 1}
                    onClick={() => setPage(current + 1)}
                  >
                    <ChevronRight size={15} strokeWidth={1.5} />
                  </IconButton>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(qrModalLink)}
        onClose={() => setQrModalLink(null)}
        title="QR Code"
        subtitle={qrModalLink?.targetUrl}
        maxWidth="max-w-[380px]"
      >
        {qrModalLink && (
          <QrCodeCard
            shortUrl={qrModalLink.shortUrl}
            onCopy={() => handleCopy(qrModalLink)}
            onOpen={() => openTarget(qrModalLink.targetUrl)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          const res = await deleteLink(target.code);
          if (res.ok) {
            linksCache.remove(target.code);
            pushToast(`Deleted ${target.shortDisplay}`, "info");
          } else {
            pushToast(`Couldn't delete: ${res.error.detail}`, "error");
          }
        }}
        title="Delete short link?"
        description={
          deleteTarget
            ? `Visitors to ${deleteTarget.shortDisplay} will immediately receive a 404 page and ${deleteTarget.clicks.toLocaleString()} historical click events will be removed.`
            : ""
        }
        confirmLabel="Delete link"
      />
    </div>
  );
}
