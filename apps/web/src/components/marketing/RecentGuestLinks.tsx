"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Trash2 } from "@/components/icons";
import { IconButton } from "@/components/ui";
import {
  displayUrl,
  expiresIn,
  forgetGuestLink,
  useGuestLinks,
} from "@/lib/guest-links";
import { pushToast } from "@/lib/toast";

function RecentList() {
  const links = useGuestLinks();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (links.length === 0) return null;

  const copy = async (code: string, shortUrl: string) => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopiedCode(code);
      pushToast("Copied to clipboard", "success");
      setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      pushToast("Couldn't access the clipboard", "error");
    }
  };

  return (
    <section
      aria-labelledby="recent-guest-links"
      className="w-full max-w-[680px] text-left"
    >
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2
          id="recent-guest-links"
          className="text-[13px] font-semibold text-text-primary"
        >
          Your recent links on this device
        </h2>
        <span className="text-[12px] text-text-secondary">
          Stored only in this browser
        </span>
      </div>
      <ul className="divide-y divide-app-border overflow-hidden rounded-[12px] border border-app-border bg-app-surface">
        {links.map((l) => (
          <li key={l.code} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate font-mono text-[13px] text-accent">
                {displayUrl(l.shortUrl)}
              </div>
              <div
                className="truncate text-[12px] text-text-secondary"
                title={l.targetUrl}
              >
                {l.targetUrl}
              </div>
            </div>
            <span className="hidden shrink-0 text-[12px] text-text-secondary sm:inline">
              Expires {expiresIn(l.expiresAt)}
            </span>
            <div className="flex shrink-0 items-center gap-0.5">
              <IconButton
                label="Copy short link"
                size="sm"
                onClick={() => copy(l.code, l.shortUrl)}
              >
                {copiedCode === l.code ? (
                  <Check size={14} className="text-success" />
                ) : (
                  <Copy size={14} strokeWidth={1.75} />
                )}
              </IconButton>
              <IconButton
                label="Remove from this list"
                size="sm"
                variant="danger"
                onClick={() => forgetGuestLink(l.code)}
              >
                <Trash2 size={14} strokeWidth={1.75} />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Guest links live in localStorage, so the list only renders in the browser (after mount). */
export function RecentGuestLinks() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <RecentList /> : null;
}
