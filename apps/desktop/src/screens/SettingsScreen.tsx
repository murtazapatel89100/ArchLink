import { useNavigate } from "@solidjs/router";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { createSignal, createStore, For, Match, onSettled, Show, Switch } from "solid-js";
import {
  Activity,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Keyboard,
  LogOut,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  XCircle,
} from "@/components/icons";
import { ArchLogoTile, Button, ConfirmDialog, Modal, Toggle } from "@/components/ui";
import { errorMessage, live } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { ServerProfile } from "@/lib/mock-data";
import { actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";
import { inTauri } from "@/lib/window";

type TestResult = "ok" | "fail" | "testing";

const SECTION_LABEL = "text-[12px] font-semibold uppercase tracking-[0.06em] text-text-secondary";
const SECTION_CARD = "rounded-[12px] border border-app-border bg-app-surface p-5 arch-card-hover";
const FIELD_INPUT =
  "w-full rounded-[8px] border border-app-border bg-app-bg px-3 py-2 text-[13px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none";

// Matches package.json; the real value comes from the Tauri app config when running natively.
const FALLBACK_VERSION = "0.1.0";

function openExternal(url: string) {
  if (inTauri()) void openUrl(url);
  else window.open(url, "_blank", "noopener,noreferrer");
}

export function SettingsScreen() {
  const navigate = useNavigate();
  // Plain signal filled after mount, so the screen never waits on a <Loading> boundary for it.
  const [version, setVersion] = createSignal(FALLBACK_VERSION);
  onSettled(() => {
    if (inTauri()) void getVersion().then(setVersion);
  });
  const [shortcut, setShortcut] = createSignal("Ctrl+Shift+L");
  const [recording, setRecording] = createSignal(false);
  const [launchAtLogin, setLaunchAtLogin] = createSignal(true);
  const [showInTray, setShowInTray] = createSignal(true);
  const [notifications, setNotifications] = createSignal(true);
  const [testResults, setTestResults] = createStore<Record<string, TestResult>>({
    "srv-1": "ok",
  });
  const [addOpen, setAddOpen] = createSignal(false);
  const [newProfileName, setNewProfileName] = createSignal("");
  const [newProfileUrl, setNewProfileUrl] = createSignal("https://");
  const [checkingUpdate, setCheckingUpdate] = createSignal(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = createSignal(false);

  const accountName = () => (live() ? (state.account?.name ?? "Signed in") : "Murtaza Patel");
  const accountEmail = () => (live() ? (state.account?.email ?? "") : "murtaza@example.com");
  const accountInitials = () =>
    live()
      ? accountName()
          .split(/[\s@._-]+/)
          .filter(Boolean)
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "MP";

  const signOut = () =>
    actions
      .signOutAsync()
      .catch((err) => pushToast(errorMessage(err), "error"))
      .finally(() => navigate("/login"));

  const runConnectionTest = (prof: ServerProfile) => {
    setTestResults((r) => {
      r[prof.id] = "testing";
    });
    if (live()) {
      void actions.testProfile(prof.id).then((result) => {
        setTestResults((r) => {
          r[prof.id] = result.ok ? "ok" : "fail";
        });
        if (!result.ok && result.error) pushToast(result.error, "error");
      });
      return;
    }
    setTimeout(
      () =>
        setTestResults((r) => {
          r[prof.id] = prof.healthy ? "ok" : "fail";
        }),
      380,
    );
  };

  const handleRecordKey = (e: KeyboardEvent) => {
    if (!recording()) return;
    e.preventDefault();
    if (e.key === "Escape") {
      setRecording(false);
      return;
    }
    if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
    const parts: string[] = [];
    if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
    const combo = parts.join("+");
    setShortcut(combo);
    setRecording(false);
    pushToast(`Global shortcut updated to ${combo}`, "success");
  };

  const handleCreateProfile = async (e: SubmitEvent) => {
    e.preventDefault();
    const name = newProfileName().trim();
    const url = newProfileUrl().trim();
    if (!name || !url) return;
    if (live()) {
      try {
        await actions.addProfileAsync(name, url);
      } catch (err) {
        pushToast(errorMessage(err), "error");
        return;
      }
      setAddOpen(false);
      setNewProfileName("");
      setNewProfileUrl("https://");
      pushToast(`Added server profile "${name}"`, "success");
      return;
    }
    let host: string;
    try {
      host = new URL(url).host;
    } catch {
      host = url.replace(/^https?:\/\//, "");
    }
    actions.addProfile({
      id: `srv-${Date.now()}`,
      name,
      host,
      url,
      isDefault: false,
      googleEnabled: true,
      authMethod: "API token",
      healthy: true,
      latencyMs: 26,
    });
    setAddOpen(false);
    setNewProfileName("");
    setNewProfileUrl("https://");
    pushToast(`Added server profile "${name}"`, "success");
  };

  return (
    <div class="flex flex-col min-h-full">
      <div class="sticky top-0 z-20 flex items-center justify-between border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2">
        <h1 class="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
          Settings
        </h1>
      </div>

      <div class="w-full max-w-[860px] mx-auto p-6 space-y-5">
        {/* 1. Account */}
        <section class={SECTION_CARD}>
          <div class={cn(SECTION_LABEL, "mb-4")}>Account</div>
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3.5">
              <span class="inline-flex h-11 w-11 items-center justify-center rounded-full border border-app-border bg-app-surface-secondary font-mono text-[14px] font-semibold text-accent">
                {accountInitials()}
              </span>
              <div>
                <div class="text-[14px] font-semibold text-text-primary">{accountName()}</div>
                <div class="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
                  <Show when={accountEmail()}>
                    <span class="font-mono">{accountEmail()}</span>
                    <span>·</span>
                  </Show>
                  <span class="rounded-full border border-app-border bg-app-surface-secondary px-2 py-0.5 text-[11px] font-medium text-text-primary">
                    Signed in via {state.authMethod}
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <Show when={live() && state.authMethod === "Google"}>
                <Button variant="danger" onClick={() => setDeleteAccountOpen(true)}>
                  Delete account
                </Button>
              </Show>
              <Button
                variant="secondary"
                leftIcon={<LogOut size={14} strokeWidth={1.5} />}
                onClick={signOut}
              >
                Sign out
              </Button>
            </div>
          </div>
        </section>

        {/* 2. Server profiles */}
        <section class={SECTION_CARD}>
          <div class="flex items-center justify-between mb-4">
            <div>
              <div class={SECTION_LABEL}>Server Profiles</div>
              <p class="text-[12px] text-text-secondary mt-0.5">
                Switch seamlessly between personal, team, and homelab ArchLink instances
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Plus size={14} strokeWidth={1.5} />}
              onClick={() => setAddOpen(true)}
            >
              Add server
            </Button>
          </div>

          <div class="divide-y divide-app-border rounded-[10px] border border-app-border bg-app-bg/40">
            <For each={state.profiles}>
              {(prof) => (
                <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      title={prof.isDefault ? "Default server" : "Set as default server"}
                      aria-label={prof.isDefault ? "Default server" : "Set as default server"}
                      aria-pressed={prof.isDefault ? "true" : "false"}
                      onClick={() => {
                        actions
                          .setDefaultProfileAsync(prof.id)
                          .then(() => {
                            pushToast(`Set "${prof.name}" as default server`, "success");
                            if (!state.signedIn) navigate("/login");
                          })
                          .catch((err) => pushToast(errorMessage(err), "error"));
                      }}
                      class={cn(
                        "p-1 rounded transition-colors cursor-pointer",
                        prof.isDefault
                          ? "text-warning"
                          : "text-text-secondary/50 hover:text-text-secondary",
                      )}
                    >
                      <Star
                        size={15}
                        strokeWidth={1.75}
                        fill={prof.isDefault ? "currentColor" : "none"}
                      />
                    </button>
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="text-[14px] font-medium text-text-primary">{prof.name}</span>
                        <Show when={prof.isDefault}>
                          <span class="rounded-full bg-accent/12 px-2 py-0.5 text-[10px] font-medium text-accent">
                            Default
                          </span>
                        </Show>
                      </div>
                      <div class="font-mono text-[12px] text-text-secondary truncate">
                        {prof.url}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    <Switch>
                      <Match when={testResults[prof.id] === "ok"}>
                        <span class="inline-flex items-center gap-1 rounded-full bg-success/12 px-2.5 py-0.5 font-mono text-[11px] text-success">
                          <CheckCircle2 size={12} />
                          <span>200 OK · {prof.latencyMs ?? 18}ms</span>
                        </span>
                      </Match>
                      <Match when={testResults[prof.id] === "fail"}>
                        <span class="inline-flex items-center gap-1 rounded-full bg-error/12 px-2.5 py-0.5 font-mono text-[11px] text-error">
                          <XCircle size={12} />
                          <span>Unreachable</span>
                        </span>
                      </Match>
                    </Switch>

                    <Button
                      size="sm"
                      variant="secondary"
                      loading={testResults[prof.id] === "testing"}
                      leftIcon={<Activity size={13} strokeWidth={1.5} />}
                      onClick={() => runConnectionTest(prof)}
                    >
                      Test connection
                    </Button>

                    <Show when={!prof.isDefault}>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove ${prof.name}`}
                        onClick={() => {
                          actions
                            .removeProfileAsync(prof.id)
                            .then(() => pushToast(`Removed "${prof.name}"`, "info"))
                            .catch((err) => pushToast(errorMessage(err), "error"));
                        }}
                      >
                        <Trash2
                          size={14}
                          strokeWidth={1.5}
                          class="text-text-secondary hover:text-error"
                        />
                      </Button>
                    </Show>
                  </div>
                </div>
              )}
            </For>
          </div>
        </section>

        {/* 3. Desktop settings */}
        <section class={SECTION_CARD}>
          <div class={cn(SECTION_LABEL, "mb-4")}>Desktop App (Tauri)</div>

          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-border">
              <div>
                <div class="text-[14px] font-medium text-text-primary">
                  Global Quick Shorten shortcut
                </div>
                <div class="text-[12px] text-text-secondary mt-0.5">
                  Shorten the URL currently on your clipboard from any application
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRecording(true)}
                onKeyDown={handleRecordKey}
                onBlur={() => setRecording(false)}
                class={cn(
                  "inline-flex items-center gap-2 rounded-[8px] border px-3 py-1.5 font-mono text-[12px] font-medium transition-colors cursor-pointer",
                  recording()
                    ? "border-accent bg-accent/12 text-accent animate-pulse"
                    : "border-app-border bg-app-surface-secondary text-text-primary hover:border-accent",
                )}
              >
                <Keyboard size={14} strokeWidth={1.5} class="text-accent" />
                <span>{recording() ? "Press shortcut keys…" : shortcut()}</span>
              </button>
            </div>

            <Toggle
              checked={launchAtLogin()}
              onChange={setLaunchAtLogin}
              label="Launch at login"
              description="Start ArchLink silently in the background when you sign in"
            />
            <Toggle
              checked={showInTray()}
              onChange={setShowInTray}
              label="Show in system tray"
              description="Keep the 360×220 Quick Shorten popover accessible from the menu bar"
            />
            <Toggle
              checked={notifications()}
              onChange={setNotifications}
              label="Desktop notifications"
              description="Display a native toast whenever a clipboard URL is shortened"
            />
          </div>
        </section>

        {/* 4. About (the web-only Appearance section is omitted on desktop: dark only) */}
        <section class={SECTION_CARD}>
          <div class={cn(SECTION_LABEL, "mb-4")}>About</div>
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3.5">
              <ArchLogoTile size={32} radius={8} />
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-[15px] font-semibold text-text-primary">ArchLink</span>
                  <span class="rounded-full border border-app-border bg-app-surface-secondary px-2 py-0.5 font-mono text-[11px] text-text-secondary">
                    v{version()}
                  </span>
                </div>
                <div class="mt-1 flex items-center gap-1.5 text-[12px] text-text-secondary">
                  <span>Part of the Arch suite</span>
                  <span>·</span>
                  <span class="inline-flex items-center gap-1 text-text-primary">
                    <Calculator size={12} class="text-[#4F8CFF]" />
                    <span>Sibling to ArchCalc</span>
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                loading={checkingUpdate()}
                leftIcon={<RefreshCw size={13} strokeWidth={1.5} />}
                onClick={() => {
                  setCheckingUpdate(true);
                  setTimeout(() => {
                    setCheckingUpdate(false);
                    pushToast(`ArchLink v${version()} is up to date`, "success");
                  }, 450);
                }}
              >
                Check for updates
              </Button>
              <Button
                size="sm"
                variant="ghost"
                rightIcon={<ExternalLink size={12} />}
                onClick={() => pushToast("Opening ArchLink self-hosting docs", "info")}
              >
                Docs
              </Button>
              <Button
                size="sm"
                variant="ghost"
                rightIcon={<ExternalLink size={12} />}
                onClick={() => openExternal("https://github.com/murtazapatel89100")}
              >
                GitHub
              </Button>
            </div>
          </div>
        </section>
      </div>

      <Modal
        open={addOpen()}
        onClose={() => setAddOpen(false)}
        title="Add server profile"
        maxWidth="max-w-[420px]"
      >
        <form onSubmit={handleCreateProfile} class="space-y-4">
          <div>
            <label
              for="profile-name"
              class="block text-[13px] font-medium text-text-primary mb-1.5"
            >
              Profile name
            </label>
            <input
              id="profile-name"
              ref={(el) => queueMicrotask(() => el.focus())}
              required
              value={newProfileName()}
              onInput={(e) => setNewProfileName(e.currentTarget.value)}
              placeholder="Work VPN Server"
              class={FIELD_INPUT}
            />
          </div>
          <div>
            <label for="profile-url" class="block text-[13px] font-medium text-text-primary mb-1.5">
              Server URL
            </label>
            <input
              id="profile-url"
              required
              value={newProfileUrl()}
              onInput={(e) => setNewProfileUrl(e.currentTarget.value)}
              placeholder="https://go.company.internal"
              class={cn(FIELD_INPUT, "font-mono")}
            />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save profile
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteAccountOpen()}
        onClose={() => setDeleteAccountOpen(false)}
        onConfirm={() => {
          actions
            .deleteAccountAsync()
            .then(() => {
              pushToast("Account deleted", "info");
              navigate("/login");
            })
            .catch((err) => pushToast(errorMessage(err), "error"));
        }}
        title="Delete your account?"
        description={`Permanently delete ${accountEmail() || "this account"} on ${activeProfile().host}, with all its links, click history and tokens. This can't be undone.`}
        confirmLabel="Delete account"
      />
    </div>
  );
}
