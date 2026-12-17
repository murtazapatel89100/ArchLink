import { createSignal, Show } from "solid-js";
import { Check, ClipboardPaste, Copy, RotateCcw } from "@/components/icons";
import { ArchLogoTile, Button } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { actions, activeProfile, shortUrlOf } from "@/lib/store";
import { pushToast } from "@/lib/toast";

export interface TrayPopoverScreenProps {
  /** Start in the "copied" result state with this code (used by stories). */
  initialCode?: string;
}

/**
 * Quick Shorten popover — the 360×220 window opened from the tray icon or Ctrl+Shift+L.
 * Rendered centered here; a dedicated frameless Tauri window will host it later.
 */
export function TrayPopoverScreen(props: TrayPopoverScreenProps) {
  const [url, setUrl] = createSignal(
    "https://github.com/murtazapatel89100/ArchCalc/releases/tag/v2.1.0",
  );
  const [alias, setAlias] = createSignal("");
  const [expiry, setExpiry] = createSignal("Never");
  const [shortenedCode, setShortenedCode] = createSignal<string | null>(props.initialCode ?? null);

  const host = () => activeProfile().host;
  const copyShortUrl = (code: string) => void navigator.clipboard?.writeText(shortUrlOf(code));

  const handleQuickShorten = async (e: SubmitEvent) => {
    e.preventDefault();
    const target = url().trim();
    if (!target.startsWith("http")) return;
    const days = expiry() === "Never" ? 0 : Number.parseInt(expiry(), 10);
    try {
      const item = await actions.createLinkAsync(
        {
          url: target,
          alias: alias().trim(),
          expiresAt: days ? new Date(Date.now() + days * 86_400_000) : undefined,
        },
        () => ({
          id: `lnk-tray-${Date.now()}`,
          code: alias().trim() || "aB3xY9k",
          targetUrl: target,
          domain: new URL(target).hostname.replace(/^www\./, ""),
          clicks: 0,
          rangeDeltaPct: 0,
          sparkline: Array(14).fill(0),
          createdRelative: "Just now",
          createdAt: "06 Mar 2026, 16:40 UTC",
          expiresLabel: expiry(),
          status: "active",
          isCustomAlias: Boolean(alias().trim()),
          createdBy: "murtaza@example.com",
          dailySeries: [],
          countries: [],
          devices: [],
          referrers: [],
        }),
      );
      setShortenedCode(item.code);
      void navigator.clipboard?.writeText(item.shortUrl ?? shortUrlOf(item.code));
      pushToast(`Link shortened — ${host()}/${item.code} copied`, "success");
    } catch (err) {
      pushToast(errorMessage(err), "error");
    }
  };

  return (
    <div class="flex min-h-full w-full items-center justify-center bg-app-bg p-6 select-none">
      <div
        style={{ width: "360px", height: "220px" }}
        class="relative flex flex-col justify-between rounded-[12px] border border-app-border bg-app-surface p-4 shadow-2xl overflow-hidden"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <ArchLogoTile size={16} radius={4} />
            <span class="text-[12px] font-semibold text-text-primary">Quick Shorten</span>
          </div>
          <span class="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent">
            <ClipboardPaste size={10} />
            clipboard
          </span>
        </div>

        <Show
          when={shortenedCode()}
          fallback={
            <form onSubmit={handleQuickShorten} class="flex flex-1 flex-col justify-between pt-2.5">
              <input
                type="url"
                required
                aria-label="URL to shorten"
                value={url()}
                onInput={(e) => setUrl(e.currentTarget.value)}
                placeholder="https://…"
                class="h-8 w-full rounded-[8px] border border-app-border bg-app-bg px-2.5 font-mono text-[12px] text-text-primary focus:border-accent focus:outline-none"
              />

              <div class="grid grid-cols-5 gap-2">
                <div class="col-span-3 flex items-center rounded-[8px] border border-app-border bg-app-bg overflow-hidden">
                  <span class="pl-2.5 pr-1 font-mono text-[11px] text-text-secondary">/</span>
                  <input
                    type="text"
                    aria-label="Custom alias"
                    value={alias()}
                    onInput={(e) => setAlias(e.currentTarget.value)}
                    placeholder="alias (opt)"
                    class="h-8 w-full bg-transparent pr-2 font-mono text-[12px] text-text-primary placeholder:text-text-secondary/60 focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Link expiration"
                  value={expiry()}
                  onChange={(e) => setExpiry(e.currentTarget.value)}
                  class="col-span-2 h-8 rounded-[8px] border border-app-border bg-app-bg px-2 text-[12px] text-text-primary focus:border-accent focus:outline-none"
                >
                  <option value="Never">Never</option>
                  <option value="1d">1 day</option>
                  <option value="7d">7 days</option>
                  <option value="30d">30 days</option>
                </select>
              </div>

              <Button type="submit" variant="primary" size="md" class="w-full h-8 text-[13px]">
                Shorten &amp; Copy
              </Button>
            </form>
          }
        >
          {(code) => (
            <div class="flex flex-1 flex-col justify-between pt-3">
              <div class="rounded-[8px] border border-success/30 bg-success/8 px-3 py-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono text-[15px] font-semibold text-accent truncate">
                    {host()}/{code()}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyShortUrl(code())}
                    class="inline-flex items-center gap-1 rounded-[6px] bg-app-surface px-2 py-1 text-[11px] font-medium text-text-primary border border-app-border cursor-pointer"
                  >
                    <Copy size={11} />
                    Copy
                  </button>
                </div>
                <div class="mt-1 font-mono text-[11px] text-text-secondary truncate">{url()}</div>
              </div>

              <div class="flex items-center justify-between rounded-[8px] border border-app-border bg-app-surface-secondary px-3 py-1.5 text-[12px]">
                <span class="inline-flex items-center gap-1.5 font-medium text-success">
                  <Check size={13} strokeWidth={2.25} />
                  <span>Copied to clipboard</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShortenedCode(null)}
                  class="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  <RotateCcw size={11} />
                  New
                </button>
              </div>
            </div>
          )}
        </Show>
      </div>
    </div>
  );
}
