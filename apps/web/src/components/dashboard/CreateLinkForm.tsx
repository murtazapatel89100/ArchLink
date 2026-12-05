"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Link2,
  RotateCcw,
  X,
} from "@/components/icons";
import {
  Button,
  buttonClasses,
  QrCodeCard,
  SegmentedControl,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { randomCode } from "@/lib/guest-links";
import { MOCK_USER, RESERVED_WORDS, type ShortLinkItem } from "@/lib/mock-data";
import { site } from "@/lib/site";
import { actions, useLinks } from "@/lib/store";
import { pushToast } from "@/lib/toast";

type ExpiryOption = "never" | "1d" | "7d" | "30d" | "custom";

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
  initialUrl?: string;
}

export function CreateLinkForm({ initialUrl = "" }: CreateLinkFormProps) {
  const links = useLinks();
  const host = site.shortHost;

  const [targetUrl, setTargetUrl] = useState(initialUrl);
  const [alias, setAlias] = useState("");
  const [expiry, setExpiry] = useState<ExpiryOption>("never");
  const [customDate, setCustomDate] = useState("2026-04-15T18:00");
  const [createdLink, setCreatedLink] = useState<ShortLinkItem | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Live URL validation
  const trimmedUrl = targetUrl.trim();
  const urlState = !trimmedUrl
    ? "idle"
    : URL_PATTERN.test(trimmedUrl)
      ? "valid"
      : "invalid";

  // Live custom alias availability
  const aliasState: AliasState = (() => {
    const clean = alias.trim();
    if (!clean) return { status: "empty" };
    const lower = clean.toLowerCase();
    if (RESERVED_WORDS.has(lower))
      return { status: "reserved", message: "reserved word" };
    if (links.some((l) => l.code.toLowerCase() === lower))
      return { status: "taken", message: "taken" };
    if (!/^[a-zA-Z0-9-_]+$/.test(clean)) {
      return { status: "invalid", message: "letters, numbers, - and _ only" };
    }
    return { status: "available", message: "available" };
  })();

  const canSubmit =
    urlState === "valid" &&
    (aliasState.status === "empty" || aliasState.status === "available");

  const handleShorten = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;

    const code = alias.trim() || randomCode();

    let domain = "example.com";
    try {
      domain = new URL(trimmedUrl).hostname.replace(/^www\./, "");
    } catch {
      domain = "example.com";
    }

    const item: ShortLinkItem = {
      id: `lnk-${Date.now()}`,
      code,
      targetUrl: trimmedUrl,
      domain,
      clicks: 0,
      rangeDeltaPct: 0,
      sparkline: Array.from({ length: 14 }, () => 0),
      createdRelative: "Just now",
      createdAt: new Date().toUTCString().replace("GMT", "UTC"),
      expiresLabel:
        expiry === "custom"
          ? `Expires ${customDate.slice(0, 10)}`
          : EXPIRY_LABEL[expiry],
      status: expiry === "1d" ? "expiring" : "active",
      isCustomAlias: Boolean(alias.trim()),
      createdBy: MOCK_USER.email,
      dailySeries: [],
      countries: [],
      devices: [],
      referrers: [],
    };

    actions.addLink(item);
    pushToast(`Link shortened — ${host}/${item.code}`, "success");
    setCreatedLink(item);
  };

  if (createdLink) {
    const fullShort = `${host}/${createdLink.code}`;
    return (
      <div className="space-y-5">
        <div className="rounded-[12px] border border-success/30 bg-success/8 p-4 text-center">
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-success/15 text-success mb-2">
            <Check size={17} strokeWidth={2.25} />
          </div>
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-text-secondary">
            Short link ready
          </div>
          <div className="mt-1.5 font-mono text-[22px] sm:text-[24px] font-semibold text-accent break-all">
            {fullShort}
          </div>
          <div className="mt-1 font-mono text-[12px] text-text-secondary truncate max-w-md mx-auto">
            {createdLink.targetUrl}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="primary"
              leftIcon={copiedUrl ? <Check size={15} /> : <Copy size={15} />}
              onClick={() => {
                void navigator.clipboard?.writeText(`https://${fullShort}`);
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 1800);
              }}
            >
              {copiedUrl ? "Copied" : "Copy short URL"}
            </Button>
            <Button
              variant="secondary"
              leftIcon={<ExternalLink size={15} />}
              onClick={() =>
                window.open(
                  createdLink.targetUrl,
                  "_blank",
                  "noopener,noreferrer",
                )
              }
            >
              Open
            </Button>
          </div>
        </div>

        <QrCodeCard shortUrl={fullShort} />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[12px] text-text-secondary">
            Expiry:{" "}
            <strong className="font-medium text-text-primary">
              {createdLink.expiresLabel}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              leftIcon={<RotateCcw size={14} />}
              onClick={() => {
                setCreatedLink(null);
                setTargetUrl("");
                setAlias("");
              }}
            >
              Create another
            </Button>
            <Link
              href={`/dashboard/links/${createdLink.code}`}
              className={buttonClasses("secondary", "md")}
            >
              View link
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleShorten} className="space-y-5">
      {/* Destination URL */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="create-link-url"
            className="text-[13px] font-medium text-text-primary"
          >
            Destination URL
          </label>
          {urlState === "valid" && (
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-success">
              <Check size={13} strokeWidth={2.25} />
              <span>Valid URL</span>
            </span>
          )}
        </div>
        <div className="relative flex items-center">
          <Link2
            size={16}
            strokeWidth={1.5}
            className="pointer-events-none absolute left-3.5 text-text-secondary"
          />
          <input
            id="create-link-url"
            // biome-ignore lint/a11y/noAutofocus: the URL field is the only thing on this page
            autoFocus
            type="text"
            inputMode="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.currentTarget.value)}
            placeholder="https://example.com/very/long/path?utm_source=newsletter"
            className={cn(
              "w-full rounded-[8px] border bg-app-bg pl-10 pr-9 py-2.5 font-mono text-[13px] text-text-primary placeholder:text-text-secondary focus:outline-none transition-colors",
              urlState === "invalid"
                ? "border-error focus:border-error"
                : urlState === "valid"
                  ? "border-success/50 focus:border-accent"
                  : "border-app-border focus:border-accent",
            )}
          />
          {urlState === "valid" && (
            <Check
              size={15}
              strokeWidth={2.25}
              className="pointer-events-none absolute right-3 text-success"
            />
          )}
          {urlState === "invalid" && (
            <X
              size={15}
              strokeWidth={2.25}
              className="pointer-events-none absolute right-3 text-error"
            />
          )}
        </div>
        {urlState === "invalid" && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-error">
            <AlertTriangle size={13} strokeWidth={1.75} />
            <span>Must start with http:// or https://</span>
          </p>
        )}
      </div>

      {/* Custom alias with fixed host prefix */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="create-link-alias"
            className="text-[13px] font-medium text-text-primary"
          >
            Custom alias{" "}
            <span className="text-text-secondary font-normal">(optional)</span>
          </label>
          {aliasState.status === "available" && (
            <span className="inline-flex items-center gap-1 font-mono text-[12px] text-success">
              <Check size={13} strokeWidth={2.25} />
              <span>available</span>
            </span>
          )}
          {aliasState.status === "taken" && (
            <span className="inline-flex items-center gap-1 font-mono text-[12px] text-error">
              <X size={13} strokeWidth={2.25} />
              <span>409 — taken</span>
            </span>
          )}
          {aliasState.status === "reserved" && (
            <span className="inline-flex items-center gap-1 font-mono text-[12px] text-warning">
              <AlertTriangle size={13} strokeWidth={2} />
              <span>reserved word</span>
            </span>
          )}
          {aliasState.status === "invalid" && (
            <span className="inline-flex items-center gap-1 font-mono text-[12px] text-error">
              <X size={13} strokeWidth={2.25} />
              <span>letters, numbers, - and _ only</span>
            </span>
          )}
        </div>

        <div
          className={cn(
            "flex items-center rounded-[8px] border bg-app-bg overflow-hidden transition-colors focus-within:border-accent",
            aliasState.status === "taken" || aliasState.status === "invalid"
              ? "border-error"
              : aliasState.status === "reserved"
                ? "border-warning"
                : "border-app-border",
          )}
        >
          <span className="border-r border-app-border bg-app-surface-secondary/70 px-3 py-2 font-mono text-[13px] text-text-secondary select-none">
            {host}/
          </span>
          <input
            id="create-link-alias"
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.currentTarget.value)}
            placeholder="random-7-char"
            className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-[13px] text-text-primary placeholder:text-text-secondary/60 focus:outline-none"
          />
        </div>
        <p className="mt-1 text-[11px] text-text-secondary">
          Leave blank to generate a collision-resistant 7-character Base62 code.
        </p>
      </div>

      {/* Expiry segmented control */}
      <div>
        <span className="block text-[13px] font-medium text-text-primary mb-1.5">
          Expiration
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<ExpiryOption>
            size="sm"
            value={expiry}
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

        {expiry === "custom" && (
          <div className="mt-2.5 relative flex items-center max-w-[260px]">
            <Calendar
              size={14}
              strokeWidth={1.5}
              className="pointer-events-none absolute left-3 text-accent"
            />
            <input
              type="datetime-local"
              aria-label="Custom expiry date and time"
              value={customDate}
              onChange={(e) => setCustomDate(e.currentTarget.value)}
              className="w-full rounded-[8px] border border-app-border bg-app-bg pl-9 pr-3 py-1.5 font-mono text-[12px] text-text-primary focus:border-accent focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Submit */}
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          type="submit"
          variant="primary"
          disabled={!canSubmit}
          className="min-w-[132px]"
        >
          Shorten
        </Button>
      </div>
    </form>
  );
}
