import type { JSX } from "@solidjs/web";
import { createSignal, For, Match, Switch } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import {
  AlertCircle,
  Bell,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  Link2Off,
  RefreshCw,
  WifiOff,
} from "@/components/icons";
import {
  ArchLogoTile,
  Button,
  Checkbox,
  Kbd,
  ScopeChip,
  SegmentedControl,
  StatusPill,
  Toggle,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { pushToast, toasts } from "@/lib/toast";

const HOST = "go.example.com";

const meta = {
  title: "System/States",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function SectionLabel(props: { children: JSX.Element }) {
  return (
    <div class="text-[12px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
      {props.children}
    </div>
  );
}

function Section(props: { children: JSX.Element; class?: string }) {
  return (
    <section
      class={cn(
        "rounded-[12px] border border-app-border bg-app-surface p-5 space-y-4",
        props.class,
      )}
    >
      {props.children}
    </section>
  );
}

export const OfflineBanner: Story = {
  render: () => (
    <Section>
      <SectionLabel>Offline / Server Unreachable Banner</SectionLabel>
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-error/35 bg-error/10 px-4 py-3 text-[13px] text-text-primary">
        <div class="flex items-center gap-2.5">
          <WifiOff size={16} strokeWidth={1.75} class="text-error shrink-0" />
          <span>
            Cannot reach <strong class="font-mono font-medium">{HOST}</strong>. Showing cached links
            — changes will sync when reconnected.
          </span>
        </div>
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<RefreshCw size={13} />}
          onClick={() => pushToast(`Reconnected to ${HOST} (18ms)`, "success")}
        >
          Retry
        </Button>
      </div>
    </Section>
  ),
};

const TOAST_STYLE = {
  success: {
    border: "border-success/30",
    icon: () => <CheckCircle2 size={16} class="text-success shrink-0" />,
  },
  error: {
    border: "border-error/30",
    icon: () => <AlertCircle size={16} class="text-error shrink-0" />,
  },
  info: { border: "border-accent/30", icon: () => <Info size={16} class="text-accent shrink-0" /> },
} as const;

export const Toasts: Story = {
  render: () => (
    <Section>
      <SectionLabel>Toast Notifications (Bottom-Right)</SectionLabel>
      <div class="space-y-2.5">
        <div class="flex items-center gap-2.5 rounded-[10px] border border-success/30 bg-app-surface-secondary px-3.5 py-2.5 text-[13px]">
          <CheckCircle2 size={16} class="text-success shrink-0" />
          <span class="flex-1 text-text-primary">
            Copied <span class="font-mono text-accent">{HOST}/aB3xY9k</span> to clipboard
          </span>
        </div>
        <div class="flex items-center gap-2.5 rounded-[10px] border border-error/30 bg-app-surface-secondary px-3.5 py-2.5 text-[13px]">
          <AlertCircle size={16} class="text-error shrink-0" />
          <span class="flex-1 text-text-primary">
            409 Conflict — Custom alias “promo” is already in use
          </span>
        </div>
        <div class="flex items-center gap-2.5 rounded-[10px] border border-accent/30 bg-app-surface-secondary px-3.5 py-2.5 text-[13px]">
          <Info size={16} class="text-accent shrink-0" />
          <span class="flex-1 text-text-primary">Token “github-actions” revoked immediately</span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2 pt-1">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => pushToast(`Link shortened — ${HOST}/aB3xY9k copied`, "success")}
        >
          Trigger Success Toast
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => pushToast("Server returned 429 — try again in 34s", "error")}
        >
          Trigger Error Toast
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => pushToast("Switched profile to Home server", "info")}
        >
          Trigger Info Toast
        </Button>
      </div>
      {/* Live toasts from the toast store (the app renders these in its bottom-right viewport) */}
      <div class="fixed bottom-4 right-4 z-50 flex w-[340px] flex-col gap-2">
        <For each={toasts()}>
          {(t) => (
            <div
              class={cn(
                "flex items-center gap-2.5 rounded-[10px] border bg-app-surface-secondary px-3.5 py-2.5 text-[13px] shadow-xl animate-in",
                TOAST_STYLE[t.type].border,
              )}
            >
              {TOAST_STYLE[t.type].icon()}
              <span class="flex-1 text-text-primary">{t.text}</span>
            </div>
          )}
        </For>
      </div>
    </Section>
  ),
};

export const NativeNotification: Story = {
  render: () => (
    <Section>
      <SectionLabel>Native OS Desktop Notification</SectionLabel>
      <div class="flex items-center justify-center rounded-[10px] border border-app-border bg-app-bg p-6">
        <div class="w-full max-w-[360px] rounded-[12px] border border-app-border bg-app-surface p-3.5 shadow-xl flex items-start gap-3">
          <ArchLogoTile size={32} radius={8} />
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between">
              <span class="text-[13px] font-semibold text-text-primary">Link shortened</span>
              <span class="inline-flex items-center gap-1 text-[11px] text-text-secondary">
                <Bell size={11} /> now
              </span>
            </div>
            <p class="mt-0.5 font-mono text-[12px] text-accent">{HOST}/aB3xY9k copied</p>
          </div>
        </div>
      </div>
    </Section>
  ),
};

function PublicErrorPage(props: { status: "404" | "410" }) {
  return (
    <div class="flex min-h-[340px] flex-col items-center justify-between bg-app-bg px-6 py-12 text-center">
      <div class="font-mono text-[11px] text-text-secondary">
        https://{HOST}/{props.status === "404" ? "unknown-code" : "talk-slides"}
      </div>

      <div class="flex flex-col items-center max-w-sm">
        <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-app-border bg-app-surface">
          <Switch>
            <Match when={props.status === "404"}>
              <Link2Off size={22} strokeWidth={1.5} class="text-text-secondary" />
            </Match>
            <Match when={props.status === "410"}>
              <Clock size={22} strokeWidth={1.5} class="text-warning" />
            </Match>
          </Switch>
        </div>
        <span class="rounded-full border border-app-border bg-app-surface px-2.5 py-0.5 font-mono text-[11px] text-text-secondary mb-2">
          HTTP {props.status}
        </span>
        <h2 class="text-[20px] font-semibold text-text-primary">
          {props.status === "404" ? "This link doesn't exist" : "This link has expired"}
        </h2>
        <p class="mt-1.5 text-[13px] text-text-secondary">
          {props.status === "404"
            ? "Check the short URL for typos or ask the sender for an updated link."
            : "The owner set an expiration time for this short link and it is no longer active."}
        </p>
      </div>

      <div class="inline-flex items-center gap-2 text-[12px] text-text-secondary">
        <ArchLogoTile size={16} radius={4} />
        <span>Powered by ArchLink</span>
      </div>
    </div>
  );
}

export const PublicPages: Story = {
  render: () => {
    const [page, setPage] = createSignal<"404" | "410">("404");
    return (
      <section class="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-3.5">
          <div>
            <SectionLabel>Public Visitor Error Pages (404 Not Found &amp; 410 Gone)</SectionLabel>
            <p class="text-[12px] text-text-secondary mt-0.5">
              Minimal centered response served to visitors hitting unknown or expired short links
            </p>
          </div>
          <SegmentedControl
            size="sm"
            value={page()}
            onChange={setPage}
            options={[
              { value: "404", label: "404 Not Found" },
              { value: "410", label: "410 Expired" },
            ]}
          />
        </div>
        <PublicErrorPage status={page()} />
      </section>
    );
  },
};

export const PublicNotFound: Story = { render: () => <PublicErrorPage status="404" /> };
export const PublicExpired: Story = { render: () => <PublicErrorPage status="410" /> };

const TOKENS = [
  { name: "app-bg", hex: "#0B0F14" },
  { name: "app-surface", hex: "#111827" },
  { name: "surface-2", hex: "#1A2233" },
  { name: "app-border", hex: "#2A3441" },
  { name: "accent", hex: "#22D3EE" },
  { name: "success", hex: "#22C55E" },
  { name: "warning", hex: "#F59E0B" },
  { name: "error", hex: "#EF4444" },
];

export const DesignTokens: Story = {
  render: () => (
    <Section>
      <SectionLabel>Arch Suite Design Tokens</SectionLabel>
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <For each={TOKENS}>
          {(tok) => (
            <div class="rounded-[10px] border border-app-border bg-app-bg/50 p-2.5">
              <div
                style={{ "background-color": tok.hex }}
                class="h-10 w-full rounded-[6px] border border-white/10"
              />
              <div class="mt-2 font-mono text-[11px] font-medium text-text-primary">{tok.name}</div>
              <div class="font-mono text-[10px] text-text-secondary">{tok.hex}</div>
            </div>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-app-border bg-app-bg/40 px-4 py-3 text-[12px]">
        <div class="flex items-center gap-3">
          <ArchLogoTile size={24} radius={6} />
          <span class="text-text-primary font-medium">ArchLink (#22D3EE Cyan)</span>
          <span class="text-text-secondary">↔</span>
          <span class="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#4F8CFF] text-white">
            <Calculator size={13} />
          </span>
          <span class="text-text-secondary">
            ArchCalc (#4F8CFF Blue — shared shell, neutrals &amp; typography)
          </span>
        </div>
        <span class="font-mono text-[11px] text-accent">Inter + JetBrains Mono · 4px grid</span>
      </div>
    </Section>
  ),
};

export const ComponentMatrix: Story = {
  render: () => {
    const [check, setCheck] = createSignal(true);
    const [toggle, setToggle] = createSignal(true);
    const [seg, setSeg] = createSignal<"7d" | "30d" | "90d">("30d");
    return (
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section>
          <SectionLabel>Buttons (Variants &amp; Sizes)</SectionLabel>
          <div class="flex flex-wrap items-center gap-2.5">
            <Button variant="primary">Primary CTA</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="primary" loading>
              Shortening
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 pt-1">
            <Button size="sm" variant="primary">
              Small Primary
            </Button>
            <Button size="sm" variant="secondary">
              Small Secondary
            </Button>
            <Button size="sm" variant="danger">
              Revoke
            </Button>
          </div>
        </Section>

        <Section>
          <SectionLabel>Status Pills, Scope Chips &amp; Shortcuts</SectionLabel>
          <div class="flex flex-wrap items-center gap-2">
            <StatusPill status="active" label="Active" />
            <StatusPill status="expiring" label="Expires in 3d" />
            <StatusPill status="expired" label="Expired" />
            <StatusPill status="active" isCustomAlias showAliasPill />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <ScopeChip scope="links:read" />
            <ScopeChip scope="links:write" />
            <ScopeChip scope="stats:read" />
            <Kbd>Ctrl+K</Kbd>
            <Kbd>Ctrl+Shift+L</Kbd>
            <Kbd>N</Kbd>
          </div>
        </Section>

        <Section class="lg:col-span-2">
          <SectionLabel>Interactive Controls (Segmented, Checkbox, Toggle)</SectionLabel>
          <div class="flex flex-wrap items-center justify-between gap-6">
            <SegmentedControl
              value={seg()}
              onChange={setSeg}
              options={[
                { value: "7d", label: "7 days" },
                { value: "30d", label: "30 days" },
                { value: "90d", label: "90 days" },
              ]}
            />
            <Checkbox
              checked={check()}
              onChange={setCheck}
              label="links:write"
              monoLabel
              description="Allow creating short links"
            />
            <div class="w-64">
              <Toggle
                checked={toggle()}
                onChange={setToggle}
                label="Show in tray"
                description="Enable Quick Shorten"
              />
            </div>
          </div>
        </Section>
      </div>
    );
  },
};
