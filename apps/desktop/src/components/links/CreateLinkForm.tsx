import { createMemo, createSignal, Match, Show, Switch } from "solid-js";
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  RotateCcw,
  X,
} from "@/components/icons";
import { Button, QrCodeCard, SegmentedControl } from "@/components/ui";
import { ApiError, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { RESERVED_WORDS, type ShortLinkItem } from "@/lib/mock-data";
import { actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

type ExpiryOption = "never" | "1d" | "7d" | "30d" | "custom";
export type SimulatedCreateError = "none" | "409" | "429";

type AliasState =
  | { status: "empty" }
  | { status: "reserved" | "taken" | "invalid" | "available"; message: string };

const URL_PATTERN = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

const EXPIRY_LABEL: Record<Exclude<ExpiryOption, "custom">, string> = {
  never: "Never",
  "1d": "Expires in 1d",
  "7d": "Expires in 7d",
  "30d": "Expires in 30d",
};

export interface CreateLinkFormProps {
  inModal?: boolean;
  initialUrl?: string;
  /** Called after "Create another" is not chosen — e.g. to close the hosting modal. */
  onDone?: () => void;
  /** Mock API error to show (Storybook / until the real API is wired). */
  simulateError?: SimulatedCreateError;
}

export function CreateLinkForm(props: CreateLinkFormProps) {
  const host = () => activeProfile().host;

  // Function form: seeded from props (a writable derived signal), editable afterwards.
  const [targetUrl, setTargetUrl] = createSignal(() => props.initialUrl ?? "");
  const [alias, setAlias] = createSignal<string>(() =>
    props.simulateError === "409" ? "promo" : "",
  );
  const [expiry, setExpiry] = createSignal<ExpiryOption>("never");
  const [customDate, setCustomDate] = createSignal("2026-04-15T18:00");
  const [simulatedError, setSimulatedError] = createSignal<SimulatedCreateError>(
    () => props.simulateError ?? "none",
  );
  const [createdLink, setCreatedLink] = createSignal<ShortLinkItem | null>(null);
  const [copiedUrl, setCopiedUrl] = createSignal(false);
  const [submitting, setSubmitting] = createSignal(false);
  const [rateLimitText, setRateLimitText] = createSignal("Slow down — try again in 34s");

  // Live URL validation
  const urlState = createMemo(() => {
    const trimmed = targetUrl().trim();
    if (!trimmed) return "idle";
    return URL_PATTERN.test(trimmed) ? "valid" : "invalid";
  });

  // Live custom alias availability
  const aliasState = createMemo<AliasState>(() => {
    const clean = alias().trim();
    if (!clean) return { status: "empty" };
    const lower = clean.toLowerCase();
    if (RESERVED_WORDS.has(lower)) return { status: "reserved", message: "reserved word" };
    if (simulatedError() === "409" || state.links.some((l) => l.code.toLowerCase() === lower)) {
      return { status: "taken", message: "taken" };
    }
    if (!/^[a-zA-Z0-9-_]+$/.test(clean)) {
      return { status: "invalid", message: "letters, numbers, - and _ only" };
    }
    return { status: "available", message: "available" };
  });

  const canSubmit = () =>
    urlState() === "valid" &&
    simulatedError() !== "429" &&
    !submitting() &&
    (aliasState().status === "empty" || aliasState().status === "available");

  const expiresAt = (): Date | undefined => {
    const exp = expiry();
    if (exp === "never") return undefined;
    if (exp === "custom") return new Date(customDate());
    return new Date(Date.now() + Number.parseInt(exp, 10) * 86_400_000);
  };

  /** The locally built item used outside Tauri (browser dev, Storybook, tests). */
  const mockItem = (): ShortLinkItem => {
    const code =
      alias().trim() ||
      `zK${Math.floor(10 + Math.random() * 89)}pQ${Math.floor(1 + Math.random() * 9)}`;

    let domain = "example.com";
    try {
      domain = new URL(targetUrl().trim()).hostname.replace(/^www\./, "");
    } catch {
      domain = "example.com";
    }

    const exp = expiry();
    return {
      id: `lnk-${Date.now()}`,
      code,
      targetUrl: targetUrl().trim(),
      domain,
      clicks: 0,
      rangeDeltaPct: 0,
      sparkline: Array.from({ length: 14 }, () => 0),
      createdRelative: "Just now",
      createdAt: "06 Mar 2026, 16:30 UTC",
      expiresLabel: exp === "custom" ? `Expires ${customDate().slice(0, 10)}` : EXPIRY_LABEL[exp],
      status: exp === "1d" ? "expiring" : "active",
      isCustomAlias: Boolean(alias().trim()),
      createdBy: "murtaza@example.com",
      dailySeries: [],
      countries: [],
      devices: [],
      referrers: [],
    };
  };

  const handleShorten = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!canSubmit()) return;

    setSubmitting(true);
    try {
      const item = await actions.createLinkAsync(
        { url: targetUrl().trim(), alias: alias().trim(), expiresAt: expiresAt() },
        mockItem,
      );
      pushToast(`Link shortened — ${host()}/${item.code}`, "success");
      setCreatedLink(item);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setSimulatedError("409");
      } else if (err instanceof ApiError && err.status === 429) {
        setRateLimitText(err.detail);
        setSimulatedError("429");
      } else {
        pushToast(errorMessage(err), "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Show
      when={createdLink()}
      fallback={
        <form onSubmit={handleShorten} class="space-y-5">
          {/* 429 Banner */}
          <Show when={simulatedError() === "429"}>
            <div
              role="alert"
              class="flex items-center justify-between gap-3 rounded-[8px] border border-warning/35 bg-warning/12 px-3.5 py-2.5 text-[13px] text-warning"
            >
              <div class="flex items-center gap-2">
                <Clock size={16} strokeWidth={1.75} class="shrink-0" />
                <span>
                  <strong class="font-semibold">429 Rate limited:</strong> {rateLimitText()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSimulatedError("none")}
                class="text-[12px] underline hover:no-underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          </Show>

          {/* Destination URL */}
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label for="create-link-url" class="text-[13px] font-medium text-text-primary">
                Destination URL
              </label>
              <Show when={urlState() === "valid"}>
                <span class="inline-flex items-center gap-1 text-[12px] font-medium text-success">
                  <Check size={13} strokeWidth={2.25} />
                  <span>Valid URL</span>
                </span>
              </Show>
            </div>
            <div class="relative flex items-center">
              <Link2
                size={16}
                strokeWidth={1.5}
                class="pointer-events-none absolute left-3.5 text-text-secondary"
              />
              <input
                id="create-link-url"
                autofocus
                type="text"
                value={targetUrl()}
                onInput={(e) => setTargetUrl(e.currentTarget.value)}
                placeholder="https://example.com/very/long/path?utm_source=newsletter"
                class={cn(
                  "w-full rounded-[8px] border bg-app-bg pl-10 pr-9 py-2.5 font-mono text-[13px] text-text-primary placeholder:text-text-secondary focus:outline-none transition-colors",
                  urlState() === "invalid"
                    ? "border-error focus:border-error"
                    : urlState() === "valid"
                      ? "border-success/50 focus:border-accent"
                      : "border-app-border focus:border-accent",
                )}
              />
              <Show when={urlState() === "valid"}>
                <Check
                  size={15}
                  strokeWidth={2.25}
                  class="pointer-events-none absolute right-3 text-success"
                />
              </Show>
              <Show when={urlState() === "invalid"}>
                <X
                  size={15}
                  strokeWidth={2.25}
                  class="pointer-events-none absolute right-3 text-error"
                />
              </Show>
            </div>
            <Show when={urlState() === "invalid"}>
              <p class="mt-1.5 flex items-center gap-1.5 text-[12px] text-error">
                <AlertTriangle size={13} strokeWidth={1.75} />
                <span>Must start with http:// or https://</span>
              </p>
            </Show>
          </div>

          {/* Custom alias with fixed host prefix */}
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label for="create-link-alias" class="text-[13px] font-medium text-text-primary">
                Custom alias <span class="text-text-secondary font-normal">(optional)</span>
              </label>
              <Switch>
                <Match when={aliasState().status === "available"}>
                  <span class="inline-flex items-center gap-1 font-mono text-[12px] text-success">
                    <Check size={13} strokeWidth={2.25} />
                    <span>available</span>
                  </span>
                </Match>
                <Match when={aliasState().status === "taken"}>
                  <span class="inline-flex items-center gap-1 font-mono text-[12px] text-error">
                    <X size={13} strokeWidth={2.25} />
                    <span>409 — taken</span>
                  </span>
                </Match>
                <Match when={aliasState().status === "reserved"}>
                  <span class="inline-flex items-center gap-1 font-mono text-[12px] text-warning">
                    <AlertTriangle size={13} strokeWidth={2} />
                    <span>reserved word</span>
                  </span>
                </Match>
                <Match when={aliasState().status === "invalid"}>
                  <span class="inline-flex items-center gap-1 font-mono text-[12px] text-error">
                    <X size={13} strokeWidth={2.25} />
                    <span>letters, numbers, - and _ only</span>
                  </span>
                </Match>
              </Switch>
            </div>

            <div
              class={cn(
                "flex items-center rounded-[8px] border bg-app-bg overflow-hidden transition-colors focus-within:border-accent",
                aliasState().status === "taken" || aliasState().status === "invalid"
                  ? "border-error"
                  : aliasState().status === "reserved"
                    ? "border-warning"
                    : "border-app-border",
              )}
            >
              <span class="border-r border-app-border bg-app-surface-secondary/70 px-3 py-2 font-mono text-[13px] text-text-secondary select-none">
                {host()}/
              </span>
              <input
                id="create-link-alias"
                type="text"
                value={alias()}
                onInput={(e) => {
                  setAlias(e.currentTarget.value);
                  if (simulatedError() === "409") setSimulatedError("none");
                }}
                placeholder="random-7-char"
                class="flex-1 bg-transparent px-3 py-2 font-mono text-[13px] text-text-primary placeholder:text-text-secondary/60 focus:outline-none"
              />
            </div>
            <p class="mt-1 text-[11px] text-text-secondary">
              Leave blank to generate a collision-resistant 7-character Base62 code.
            </p>
          </div>

          {/* Expiry segmented control */}
          <div>
            <span class="block text-[13px] font-medium text-text-primary mb-1.5">Expiration</span>
            <div class="flex flex-wrap items-center gap-2">
              <SegmentedControl<ExpiryOption>
                size="sm"
                value={expiry()}
                onChange={setExpiry}
                options={[
                  { value: "never", label: "Never" },
                  { value: "1d", label: "1 day" },
                  { value: "7d", label: "7 days" },
                  { value: "30d", label: "30 days" },
                  { value: "custom", label: "Custom" },
                ]}
              />
            </div>

            <Show when={expiry() === "custom"}>
              <div class="mt-2.5 relative flex items-center max-w-[260px]">
                <Calendar
                  size={14}
                  strokeWidth={1.5}
                  class="pointer-events-none absolute left-3 text-accent"
                />
                <input
                  type="datetime-local"
                  aria-label="Custom expiry date and time"
                  value={customDate()}
                  onInput={(e) => setCustomDate(e.currentTarget.value)}
                  class="w-full rounded-[8px] border border-app-border bg-app-bg pl-9 pr-3 py-1.5 font-mono text-[12px] text-text-primary focus:border-accent focus:outline-none"
                />
              </div>
            </Show>
          </div>

          {/* Submit */}
          <div class="flex items-center justify-end gap-2 pt-2">
            <Show when={props.onDone}>
              <Button variant="ghost" onClick={() => props.onDone?.()}>
                Cancel
              </Button>
            </Show>
            <Button type="submit" variant="primary" disabled={!canSubmit()} class="min-w-[132px]">
              Shorten
            </Button>
          </div>
        </form>
      }
    >
      {(link) => {
        const fullShort = () => `${host()}/${link().code}`;
        return (
          <div class="space-y-5">
            <div class="rounded-[12px] border border-success/30 bg-success/8 p-4 text-center">
              <div class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-success/15 text-success mb-2">
                <Check size={17} strokeWidth={2.25} />
              </div>
              <div class="text-[12px] font-medium uppercase tracking-[0.06em] text-text-secondary">
                Short link ready
              </div>
              <div class="mt-1.5 font-mono text-[22px] sm:text-[24px] font-semibold text-accent break-all">
                {fullShort()}
              </div>
              <div class="mt-1 font-mono text-[12px] text-text-secondary truncate max-w-md mx-auto">
                {link().targetUrl}
              </div>
              <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="primary"
                  leftIcon={
                    <Show when={copiedUrl()} fallback={<Copy size={15} />}>
                      <Check size={15} />
                    </Show>
                  }
                  onClick={() => {
                    void navigator.clipboard?.writeText(
                      createdLink()?.shortUrl ?? `https://${fullShort()}`,
                    );
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 1800);
                  }}
                >
                  {copiedUrl() ? "Copied" : "Copy short URL"}
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<ExternalLink size={15} />}
                  onClick={() => window.open(link().targetUrl, "_blank", "noopener,noreferrer")}
                >
                  Open
                </Button>
              </div>
            </div>

            <QrCodeCard shortUrl={fullShort()} compact={props.inModal} />

            <div class="flex items-center justify-between pt-1">
              <span class="text-[12px] text-text-secondary">
                Expiry: <strong class="font-medium text-text-primary">{link().expiresLabel}</strong>
              </span>
              <div class="flex items-center gap-2">
                <Button
                  variant="ghost"
                  leftIcon={<RotateCcw size={14} />}
                  onClick={() => {
                    setCreatedLink(null);
                    setAlias("");
                    setSimulatedError("none");
                  }}
                >
                  Create another
                </Button>
                <Show when={props.onDone}>
                  <Button variant="secondary" onClick={() => props.onDone?.()}>
                    Done
                  </Button>
                </Show>
              </div>
            </div>
          </div>
        );
      }}
    </Show>
  );
}
