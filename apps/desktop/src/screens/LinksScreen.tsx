import { useNavigate } from "@solidjs/router";
import { createMemo, createSignal, For, Match, Repeat, Show, Switch } from "solid-js";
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
  Button,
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
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { ShortLinkItem } from "@/lib/mock-data";
import { actions, activeProfile, shortUrlOf, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

// Server-side total from the mock API (the list holds the first page only).
const MOCK_SERVER_TOTAL = 137;

type Filter = "all" | "active" | "expired";
export type LinksViewState = "live" | "skeleton" | "empty";

export interface LinksScreenProps {
  /** Force a view state (Storybook). Defaults to live data, or empty when there are no links. */
  viewState?: LinksViewState;
}

export function LinksScreen(props: LinksScreenProps) {
  const navigate = useNavigate();
  const [search, setSearch] = createSignal("");
  const [filter, setFilter] = createSignal<Filter>("all");
  const [selectedIds, setSelectedIds] = createSignal<Set<string>>(new Set());
  const [copiedId, setCopiedId] = createSignal<string | null>(null);
  const [qrModalLink, setQrModalLink] = createSignal<ShortLinkItem | null>(null);
  const [deleteTarget, setDeleteTarget] = createSignal<ShortLinkItem | null>(null);
  const [pageSize, setPageSize] = createSignal(20);

  const host = () => activeProfile().host;
  const viewState = (): LinksViewState =>
    props.viewState ?? (state.links.length === 0 ? "empty" : "live");

  const filtered = createMemo(() => {
    const q = search().trim().toLowerCase();
    return state.links.filter((item) => {
      if (filter() === "active" && item.status === "expired") return false;
      if (filter() === "expired" && item.status !== "expired") return false;
      if (!q) return true;
      return item.code.toLowerCase().includes(q) || item.targetUrl.toLowerCase().includes(q);
    });
  });

  const counts = createMemo(() => ({
    all: state.links.length,
    active: state.links.filter((l) => l.status !== "expired").length,
    expired: state.links.filter((l) => l.status === "expired").length,
  }));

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
    void navigator.clipboard?.writeText(shortUrlOf(item.code));
    setCopiedId(item.id);
    pushToast(`Copied ${host()}/${item.code} to clipboard`, "success");
    setTimeout(() => setCopiedId(null), 1500);
  };

  const openTarget = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

  return (
    <div class="flex flex-col min-h-full">
      {/* Sticky page header: height 56 with 24 horizontal padding, surface/50 + 12px blur */}
      <div class="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2">
        <div class="flex items-center gap-2.5">
          <h1 class="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
            Links
          </h1>
          <span class="rounded-full border border-app-border bg-app-surface-secondary px-2.5 py-0.5 font-mono text-[12px] font-medium text-text-secondary tabular-nums">
            {MOCK_SERVER_TOTAL}
          </span>
        </div>

        <div class="flex items-center gap-2">
          <Button
            variant="primary"
            leftIcon={<Plus size={16} strokeWidth={2.2} />}
            rightIcon={
              <kbd class="ml-0.5 rounded bg-black/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#04141A]">
                N
              </kbd>
            }
            onClick={() => actions.openCreateModal()}
          >
            New link
          </Button>
        </div>
      </div>

      {/* Main content container: 24px padding, max width 1200 */}
      <div class="w-full max-w-[1200px] mx-auto p-6 space-y-4">
        {/* Toolbar: Search + Filter pills */}
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="relative flex-1 max-w-[360px]">
            <Search
              size={15}
              strokeWidth={1.5}
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              type="text"
              value={search()}
              onInput={(e) => setSearch(e.currentTarget.value)}
              placeholder="Filter by code or URL…"
              aria-label="Filter links by code or URL"
              class="h-9 w-full rounded-[8px] border border-app-border bg-app-surface pl-9 pr-3 text-[13px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none transition-colors"
            />
          </div>

          <SegmentedControl<Filter>
            size="sm"
            value={filter()}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: counts().all },
              { value: "active", label: "Active", count: counts().active },
              { value: "expired", label: "Expired", count: counts().expired },
            ]}
          />
        </div>

        <Switch>
          {/* LOADING SKELETON STATE */}
          <Match when={viewState() === "skeleton"}>
            <div class="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
              <div class="divide-y divide-app-border">
                <Repeat count={6}>
                  {() => (
                    <div class="flex items-center justify-between gap-4 px-5 py-4 animate-pulse">
                      <div class="flex items-center gap-3">
                        <div class="h-4 w-4 rounded bg-app-surface-secondary" />
                        <div class="h-4 w-24 rounded bg-app-surface-secondary" />
                      </div>
                      <div class="h-4 flex-1 max-w-[280px] rounded bg-app-surface-secondary" />
                      <div class="hidden sm:block h-5 w-24 rounded bg-app-surface-secondary" />
                      <div class="h-5 w-20 rounded-full bg-app-surface-secondary" />
                    </div>
                  )}
                </Repeat>
              </div>
            </div>
          </Match>

          {/* EMPTY STATE */}
          <Match when={viewState() === "empty"}>
            <div class="flex flex-col items-center justify-center rounded-[12px] border border-app-border bg-app-surface px-6 py-16 text-center">
              <div class="relative mb-5 flex h-16 w-16 items-center justify-center rounded-[16px] border border-app-border bg-app-surface-secondary">
                <div
                  aria-hidden="true"
                  class="absolute inset-0 rounded-[16px] opacity-25 blur-md brand-gradient"
                />
                <Link2 size={26} strokeWidth={1.5} class="relative text-accent" />
              </div>
              <h2 class="text-[16px] font-semibold text-text-primary">No links yet</h2>
              <p class="mt-1 max-w-sm text-[13px] text-text-secondary">
                Create short, self-hosted links with real-time click, country, referrer, and device
                analytics.
              </p>
              <div class="mt-5">
                <Button
                  variant="primary"
                  leftIcon={<Plus size={16} strokeWidth={2.2} />}
                  onClick={() => actions.openCreateModal()}
                >
                  Shorten your first URL
                </Button>
              </div>
              <p class="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[12px] text-text-secondary">
                <span>or press</span>
                <Kbd>Ctrl</Kbd>
                <span>+</span>
                <Kbd>Shift</Kbd>
                <span>+</span>
                <Kbd>L</Kbd>
                <span>anywhere to shorten your clipboard</span>
              </p>
            </div>
          </Match>

          {/* LIVE DATA VIEW: dense table */}
          <Match when={viewState() === "live"}>
            <div class="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left">
                  <thead>
                    <tr class="border-b border-app-border text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary bg-app-bg/35">
                      <th class="w-10 py-3 pl-4 pr-2">
                        <Checkbox
                          checked={
                            filtered().length > 0 &&
                            filtered().every((i) => selectedIds().has(i.id))
                          }
                          onChange={(next) => {
                            if (next) setSelectedIds(new Set(filtered().map((i) => i.id)));
                            else setSelectedIds(new Set<string>());
                          }}
                        />
                      </th>
                      <th class="py-3 px-3">Short Link</th>
                      <th class="py-3 px-3">Target URL</th>
                      <th class="py-3 px-3 whitespace-nowrap">
                        Clicks<span class="hidden xl:inline"> (14d)</span>
                      </th>
                      <th class="hidden xl:table-cell py-3 px-3">Created</th>
                      <th class="py-3 px-3">Status</th>
                      <th class="py-3 pl-3 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-app-border text-[14px]">
                    <For each={filtered()}>
                      {(item) => {
                        const isSelected = () => selectedIds().has(item.id);
                        return (
                          <tr
                            onClick={() => navigate(`/links/${item.code}`)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") navigate(`/links/${item.code}`);
                            }}
                            tabindex={0}
                            class={cn(
                              "group transition-colors duration-150 cursor-pointer",
                              isSelected() ? "bg-accent/10" : "hover:bg-app-surface-secondary/55",
                            )}
                          >
                            <td
                              class="py-3 pl-4 pr-2"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            >
                              <Checkbox
                                checked={isSelected()}
                                onChange={() => toggleRow(item.id)}
                              />
                            </td>

                            {/* Short code in mono with accent color and copy icon */}
                            <td class="py-3 px-3 whitespace-nowrap">
                              <div class="inline-flex items-center gap-1.5">
                                <span class="font-mono text-[13px] font-medium text-accent">
                                  /{item.code}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Copy ${host()}/${item.code}`}
                                  title="Copy short URL"
                                  onClick={(e) => handleCopy(item, e)}
                                  class="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-text-secondary hover:bg-app-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
                                >
                                  <Show
                                    when={copiedId() === item.id}
                                    fallback={<Copy size={13} strokeWidth={1.5} />}
                                  >
                                    <Check size={13} strokeWidth={2} class="text-success" />
                                  </Show>
                                </button>
                              </div>
                            </td>

                            {/* Target URL truncated with favicon */}
                            <td class="py-3 px-3 max-w-[150px] xl:max-w-[310px]">
                              <div class="flex items-center gap-2 min-w-0">
                                <DomainBadge domain={item.domain} />
                                <span class="font-mono text-[12px] text-text-secondary truncate">
                                  {item.targetUrl}
                                </span>
                              </div>
                            </td>

                            {/* Clicks number + 14-day mini sparkline */}
                            <td class="py-3 px-3 whitespace-nowrap">
                              <div class="inline-flex items-center gap-3">
                                <span class="w-12 text-right font-mono text-[13px] font-medium text-text-primary tabular-nums">
                                  {item.clicks.toLocaleString()}
                                </span>
                                <span class="hidden xl:inline-flex">
                                  <Sparkline
                                    data={item.sparkline}
                                    muted={item.status === "expired"}
                                  />
                                </span>
                              </div>
                            </td>

                            {/* Created relative */}
                            <td class="hidden xl:table-cell py-3 px-3 whitespace-nowrap text-[12px] text-text-secondary">
                              {item.createdRelative}
                            </td>

                            {/* Status pill */}
                            <td class="py-3 px-3 whitespace-nowrap">
                              <StatusPill
                                status={item.status}
                                label={item.status === "active" ? "Active" : item.expiresLabel}
                                isCustomAlias={item.isCustomAlias}
                                showAliasPill
                                aliasPillClass="hidden xl:inline-flex"
                              />
                            </td>

                            {/* Row actions on hover: copy, QR, open, delete */}
                            <td
                              class="py-3 pl-3 pr-4 whitespace-nowrap text-right"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            >
                              <div class="inline-flex items-center justify-end gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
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
                                <IconButton
                                  size="sm"
                                  label="Open target URL"
                                  onClick={() => openTarget(item.targetUrl)}
                                >
                                  <ExternalLink size={14} strokeWidth={1.5} />
                                </IconButton>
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
                      }}
                    </For>
                  </tbody>
                </table>
              </div>

              {/* Pagination footer: "1-20 of 137", page size select, prev/next */}
              <div class="flex flex-wrap items-center justify-between gap-3 border-t border-app-border bg-app-bg/30 px-4 py-2.5 text-[12px] text-text-secondary">
                <div class="flex items-center gap-3">
                  <span class="font-mono tabular-nums">
                    1–{Math.min(pageSize(), MOCK_SERVER_TOTAL)} of {MOCK_SERVER_TOTAL}
                  </span>
                  <Show when={selectedIds().size > 0}>
                    <span class="rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">
                      {selectedIds().size} selected
                    </span>
                  </Show>
                </div>

                <div class="flex items-center gap-2">
                  <label class="inline-flex items-center gap-1.5">
                    <span>Rows</span>
                    <select
                      value={pageSize()}
                      onChange={(e) => setPageSize(Number(e.currentTarget.value))}
                      class="rounded-[6px] border border-app-border bg-app-surface px-2 py-1 font-mono text-[12px] text-text-primary focus:border-accent focus:outline-none"
                    >
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </label>
                  <div class="flex items-center gap-1">
                    <IconButton size="sm" label="Previous page" disabled>
                      <ChevronLeft size={15} strokeWidth={1.5} />
                    </IconButton>
                    <IconButton
                      size="sm"
                      label="Next page"
                      onClick={() => pushToast("Showing page 2 preview", "info")}
                    >
                      <ChevronRight size={15} strokeWidth={1.5} />
                    </IconButton>
                  </div>
                </div>
              </div>
            </div>
          </Match>
        </Switch>
      </div>

      {/* QR Modal */}
      <Modal
        open={Boolean(qrModalLink())}
        onClose={() => setQrModalLink(null)}
        title="QR Code"
        subtitle={qrModalLink()?.targetUrl}
        maxWidth="max-w-[380px]"
      >
        <Show when={qrModalLink()}>
          {(link) => (
            <QrCodeCard
              shortUrl={`${host()}/${link().code}`}
              onCopy={() => handleCopy(link())}
              onOpen={() => openTarget(link().targetUrl)}
            />
          )}
        </Show>
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget())}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget();
          if (target) {
            actions
              .deleteLinkAsync(target.code)
              .then(() => pushToast(`Deleted ${host()}/${target.code}`, "info"))
              .catch((err) => pushToast(errorMessage(err), "error"));
          }
        }}
        title="Delete short link?"
        description={(() => {
          const target = deleteTarget();
          return target
            ? `Visitors to ${host()}/${target.code} will immediately receive a 404 page and ${target.clicks.toLocaleString()} historical click events will be removed.`
            : "";
        })()}
        confirmLabel="Delete link"
      />
    </div>
  );
}
