import { createSignal, For, Show } from "solid-js";
import { AlertTriangle, Check, Copy, KeyRound, Plus, Trash2 } from "@/components/icons";
import { Button, Checkbox, ConfirmDialog, Modal, ScopeChip } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import type { ApiTokenItem } from "@/lib/mock-data";
import { actions, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

type Scope = ApiTokenItem["scopes"][number];

const AVAILABLE_SCOPES: Array<{ id: Scope; description: string }> = [
  {
    id: "links:read",
    description: "List short links, inspect target URLs, and verify alias availability.",
  },
  {
    id: "links:write",
    description: "Create new short links, custom aliases, and delete owned short links.",
  },
  {
    id: "stats:read",
    description: "Read per-link and global click analytics, referrers, and geo breakdowns.",
  },
];

const INPUT_CLASS =
  "w-full rounded-[8px] border border-app-border bg-app-bg px-3 py-2 text-[13px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none";

export function TokensScreen(props: { openCreateInitially?: boolean }) {
  const [createOpen, setCreateOpen] = createSignal(() => props.openCreateInitially ?? false);
  const [name, setName] = createSignal("");
  const [scopes, setScopes] = createSignal<Scope[]>(["links:read", "links:write"]);
  const [expiry, setExpiry] = createSignal("365 days");
  const [revealedSecret, setRevealedSecret] = createSignal<string | null>(null);
  const [copiedSecret, setCopiedSecret] = createSignal(false);
  const [revokeTarget, setRevokeTarget] = createSignal<ApiTokenItem | null>(null);

  const toggleScope = (scope: Scope) =>
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );

  const canGenerate = () => name().trim().length > 0 && scopes().length > 0;

  const handleGenerate = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!canGenerate()) return;

    const days = expiry() === "Never" ? 0 : Number.parseInt(expiry(), 10);
    const randPart = "7nQpK4xL9vR2mWz8TcY5bJ";
    try {
      const secret = await actions.createTokenAsync(
        {
          name: name().trim(),
          scopes: scopes(),
          expiresAt: days ? new Date(Date.now() + days * 86_400_000) : undefined,
        },
        () => ({
          item: {
            id: `tok-${Date.now()}`,
            name: name().trim(),
            prefix: `alk_${randPart.slice(0, 6)}…`,
            scopes: scopes(),
            created: "06 Mar 2026",
            expires: expiry() === "Never" ? "Never" : "06 Mar 2027",
            lastUsed: "Never",
          },
          secret: `alk_${randPart}`,
        }),
      );
      setCreateOpen(false);
      setName("");
      setRevealedSecret(secret);
    } catch (err) {
      pushToast(errorMessage(err), "error");
    }
  };

  return (
    <div class="flex flex-col min-h-full">
      <div class="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-6 min-h-[56px] py-2">
        <h1 class="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
          API Tokens
        </h1>
        <Button
          variant="primary"
          leftIcon={<Plus size={16} strokeWidth={2.2} />}
          onClick={() => setCreateOpen(true)}
        >
          Create token
        </Button>
      </div>

      <div class="w-full max-w-[1200px] mx-auto p-6 space-y-5">
        <p class="text-[14px] text-text-secondary">
          Tokens let scripts and the CLI access ArchLink with limited permissions. Optional.
        </p>

        <div class="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-app-border bg-app-bg/35 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                  <th class="py-3 pl-5 pr-3">Name</th>
                  <th class="py-3 px-3">Prefix</th>
                  <th class="py-3 px-3">Scopes</th>
                  <th class="py-3 px-3">Created</th>
                  <th class="py-3 px-3">Expires</th>
                  <th class="py-3 px-3">Last used</th>
                  <th class="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-app-border text-[14px]">
                <For each={state.tokens}>
                  {(tok) => (
                    <tr class="hover:bg-app-surface-secondary/50 transition-colors">
                      <td class="py-3.5 pl-5 pr-3 font-medium text-text-primary whitespace-nowrap">
                        <div class="flex items-center gap-2">
                          <KeyRound size={15} strokeWidth={1.5} class="text-accent shrink-0" />
                          <span>{tok.name}</span>
                        </div>
                      </td>
                      <td class="py-3.5 px-3 font-mono text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.prefix}
                      </td>
                      <td class="py-3.5 px-3">
                        <div class="flex flex-wrap gap-1.5">
                          <For each={tok.scopes}>{(sc) => <ScopeChip scope={sc} />}</For>
                        </div>
                      </td>
                      <td class="py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.created}
                      </td>
                      <td class="py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.expires}
                      </td>
                      <td class="py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.lastUsed}
                      </td>
                      <td class="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<Trash2 size={13} strokeWidth={1.5} />}
                          onClick={() => setRevokeTarget(tok)}
                        >
                          Revoke
                        </Button>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Token Modal */}
      <Modal
        open={createOpen()}
        onClose={() => setCreateOpen(false)}
        title="Create API token"
        subtitle="Scoped personal access token for CLI, Raycast, or CI workflows"
        maxWidth="max-w-[460px]"
      >
        <form onSubmit={handleGenerate} class="space-y-4">
          <div>
            <label for="token-name" class="block text-[13px] font-medium text-text-primary mb-1.5">
              Token name
            </label>
            <input
              id="token-name"
              autofocus
              required
              type="text"
              value={name()}
              onInput={(e) => setName(e.currentTarget.value)}
              placeholder="e.g. workstation-cli or deploy-bot"
              class={INPUT_CLASS}
            />
          </div>

          <fieldset>
            <legend class="block text-[13px] font-medium text-text-primary mb-2">
              Permissions (scopes)
            </legend>
            <div class="space-y-2.5 rounded-[10px] border border-app-border bg-app-bg/50 p-3.5">
              <For each={AVAILABLE_SCOPES}>
                {(sc) => (
                  <Checkbox
                    checked={scopes().includes(sc.id)}
                    onChange={() => toggleScope(sc.id)}
                    label={sc.id}
                    monoLabel
                    description={sc.description}
                  />
                )}
              </For>
            </div>
          </fieldset>

          <div>
            <label
              for="token-expiry"
              class="block text-[13px] font-medium text-text-primary mb-1.5"
            >
              Expiration
            </label>
            <select
              id="token-expiry"
              value={expiry()}
              onChange={(e) => setExpiry(e.currentTarget.value)}
              class="w-full rounded-[8px] border border-app-border bg-app-bg px-3 py-2 text-[13px] text-text-primary focus:border-accent focus:outline-none"
            >
              <option value="30 days">30 days</option>
              <option value="90 days">90 days</option>
              <option value="365 days">365 days</option>
              <option value="Never">Never expire</option>
            </select>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!canGenerate()}>
              Generate token
            </Button>
          </div>
        </form>
      </Modal>

      {/* Token Created One-Time Secret Modal */}
      <Modal
        open={Boolean(revealedSecret())}
        onClose={() => setRevealedSecret(null)}
        title="Token created"
        maxWidth="max-w-[460px]"
      >
        <Show when={revealedSecret()}>
          {(secret) => (
            <div class="space-y-4">
              <div class="flex items-start gap-2.5 rounded-[8px] border border-warning/35 bg-warning/10 p-3 text-[13px] text-warning">
                <AlertTriangle size={16} strokeWidth={1.75} class="shrink-0 mt-0.5" />
                <span>
                  <strong class="font-semibold">You won't see this again.</strong> Copy and store
                  this token in your password manager or environment secrets now.
                </span>
              </div>

              <div class="flex items-center justify-between gap-2 rounded-[8px] border border-app-border bg-app-bg p-3">
                <code class="font-mono text-[13px] text-accent break-all">{secret()}</code>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={
                    <Show when={copiedSecret()} fallback={<Copy size={13} />}>
                      <Check size={13} class="text-success" />
                    </Show>
                  }
                  onClick={() => {
                    void navigator.clipboard?.writeText(secret());
                    setCopiedSecret(true);
                    pushToast("API token copied to clipboard", "success");
                    setTimeout(() => setCopiedSecret(false), 1800);
                  }}
                >
                  {copiedSecret() ? "Copied" : "Copy"}
                </Button>
              </div>

              <div class="flex justify-end">
                <Button variant="primary" onClick={() => setRevealedSecret(null)}>
                  Done
                </Button>
              </div>
            </div>
          )}
        </Show>
      </Modal>

      {/* Revoke Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(revokeTarget())}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => {
          const target = revokeTarget();
          if (target) {
            actions
              .revokeTokenAsync(target.id)
              .then(() => pushToast(`Revoked token "${target.name}"`, "info"))
              .catch((err) => pushToast(errorMessage(err), "error"));
          }
        }}
        title="Revoke API token?"
        description={
          revokeTarget()
            ? `Any scripts or CLI integrations authenticating with "${revokeTarget()?.name}" (${revokeTarget()?.prefix}) will immediately fail with 401 Unauthorized.`
            : ""
        }
        confirmLabel="Revoke token"
      />
    </div>
  );
}

export default TokensScreen;
