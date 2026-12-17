"use client";

import Link from "next/link";
import { type FormEvent, useState, useTransition } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Link2,
  QrCode,
} from "@/components/icons";
import { Button, QrCodeCard } from "@/components/ui";
import { createGuestLink } from "@/lib/actions";
import { cn } from "@/lib/cn";
import {
  displayUrl,
  type GuestLink,
  rememberGuestLink,
} from "@/lib/guest-links";
import { site } from "@/lib/site";
import { pushToast } from "@/lib/toast";

function validate(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Paste a URL to shorten.";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "That doesn't look like a URL. Include https://";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return "Only http:// and https:// links can be shortened.";
  }
  if (!url.hostname.includes("."))
    return "Enter a full domain, e.g. https://example.com/page";
  return null;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function GuestShortenForm() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GuestLink | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problem = validate(url);
    setError(problem);
    if (problem) return;
    startTransition(async () => {
      const res = await createGuestLink(url.trim());
      if (!res.ok) {
        setError(res.error.detail);
        return;
      }
      rememberGuestLink(res.data);
      setResult(res.data);
      setCopied(false);
      setShowQr(false);
      setUrl("");
      pushToast(`Link shortened — ${displayUrl(res.data.shortUrl)}`, "success");
    });
  };

  const fullUrl = result?.shortUrl ?? "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      pushToast("Copied to clipboard", "success");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      pushToast("Couldn't access the clipboard", "error");
    }
  };

  return (
    <div id="shorten" className="w-full max-w-[680px] scroll-mt-24">
      <form
        onSubmit={onSubmit}
        noValidate
        className="rounded-[14px] border border-app-border bg-app-surface p-2 shadow-2xl"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="guest-url" className="sr-only">
            Long URL
          </label>
          <div className="relative flex-1">
            <Link2
              size={18}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              id="guest-url"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://example.com/a/very/long/link?utm_source=newsletter"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "guest-url-error" : "guest-url-hint"}
              className={cn(
                "h-12 w-full rounded-[10px] border bg-app-bg pl-10 pr-3 font-mono text-[14px] text-text-primary placeholder:text-text-secondary/60 focus:outline-none",
                error
                  ? "border-error/60"
                  : "border-app-border focus:border-accent",
              )}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="h-12 px-6"
            rightIcon={<ArrowRight size={16} />}
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending ? "Shortening…" : "Shorten"}
          </Button>
        </div>
      </form>

      {error ? (
        <p
          id="guest-url-error"
          role="alert"
          className="mt-2.5 px-1 text-[13px] text-error"
        >
          {error}
        </p>
      ) : (
        <p
          id="guest-url-hint"
          className="mt-2.5 px-1 text-[13px] text-text-secondary"
        >
          No account needed · links expire after {site.guestLinkTtlDays} days
        </p>
      )}

      {result && (
        <section
          aria-label="Your short link"
          className="mt-5 rounded-[14px] border border-app-border bg-app-surface p-5 text-left animate-in"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                Your short link
              </div>
              <a
                href={fullUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block truncate font-mono text-[20px] font-medium text-accent hover:underline"
              >
                {displayUrl(result.shortUrl)}
              </a>
              <p
                className="mt-1 truncate text-[12px] text-text-secondary"
                title={result.targetUrl}
              >
                → {result.targetUrl}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                variant="secondary"
                leftIcon={
                  copied ? (
                    <Check size={15} className="text-success" />
                  ) : (
                    <Copy size={15} />
                  )
                }
                onClick={copy}
              >
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button
                variant="secondary"
                leftIcon={<ExternalLink size={15} />}
                onClick={() => window.open(fullUrl, "_blank", "noopener")}
              >
                Open
              </Button>
              <Button
                variant="ghost"
                leftIcon={<QrCode size={15} />}
                aria-expanded={showQr}
                onClick={() => setShowQr((v) => !v)}
              >
                QR
              </Button>
            </div>
          </div>

          <p className="mt-4 text-[13px] text-text-secondary">
            Expires{" "}
            <time
              dateTime={result.expiresAt}
              className="font-medium text-text-primary"
            >
              {formatDate(result.expiresAt)}
            </time>{" "}
            (in {site.guestLinkTtlDays} days)
          </p>

          {showQr && (
            <div className="mt-4">
              <QrCodeCard shortUrl={result.shortUrl} compact />
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 rounded-[10px] border border-accent/25 bg-accent-muted p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <BarChart3
                size={18}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0 text-accent"
              />
              <p className="text-[13px] text-text-primary">
                No stats on guest links. Sign in (free) for unlimited permanent
                links, custom aliases and click analytics.
              </p>
            </div>
            <Link
              href="/login?next=/dashboard/new"
              className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline"
            >
              Sign in free <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
