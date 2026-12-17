"use client";

import { type FormEvent, useState, useTransition } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Plus,
  Trash2,
} from "@/components/icons";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Modal,
  ScopeChip,
} from "@/components/ui";
import { createToken, listTokens, revokeToken } from "@/lib/actions";
import { useAction } from "@/lib/client-data";
import { pushToast } from "@/lib/toast";
import type { ApiTokenItem } from "@/lib/view";

type Scope = ApiTokenItem["scopes"][number];

const AVAILABLE_SCOPES: Array<{ id: Scope; description: string }> = [
  {
    id: "links:read",
    description:
      "List short links, inspect target URLs, and verify alias availability.",
  },
  {
    id: "links:write",
    description:
      "Create new short links, custom aliases, and delete owned short links.",
  },
  {
    id: "stats:read",
    description:
      "Read per-link and global click analytics, referrers, and geo breakdowns.",
  },
];

const EXPIRY_DAYS: Record<string, number | null> = {
  "30 days": 30,
  "90 days": 90,
  "365 days": 365,
  Never: null,
};

const INPUT_CLASS =
  "w-full rounded-[8px] border border-app-border bg-app-bg px-3 py-2 text-[13px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none";

export default function TokensPage() {
  const tokenList = useAction(() => listTokens(), "tokens");
  const tokens = tokenList.data ?? [];
  const [pending, startTransition] = useTransition();
  const [createError, setCreateError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<Scope[]>(["links:read", "links:write"]);
  const [expiry, setExpiry] = useState("365 days");
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ApiTokenItem | null>(null);

  const toggleScope = (scope: Scope) =>
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );

  const canGenerate = name.trim().length > 0 && scopes.length > 0;

  const handleGenerate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canGenerate || pending) return;

    const days = EXPIRY_DAYS[expiry];
    setCreateError(null);
    startTransition(async () => {
      const res = await createToken({
        name: name.trim(),
        scopes,
        expiresAt:
          days === null
            ? undefined
            : new Date(Date.now() + days * 86_400_000).toISOString(),
      });
      if (!res.ok) {
        setCreateError(res.error.detail);
        return;
      }
      // The secret only lives in this component's state until the dialog is closed.
      tokenList.setData([res.data.token, ...tokens]);
      setCreateOpen(false);
      setName("");
      setRevealedSecret(res.data.secret);
    });
  };

  return (
    <div className="flex flex-col min-h-full">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-app-border bg-app-surface/65 backdrop-blur-[12px] px-4 sm:px-6 min-h-[56px] py-2">
        <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.01em] text-text-primary">
          API tokens
        </h1>
        <Button
          variant="primary"
          leftIcon={<Plus size={16} strokeWidth={2.2} />}
          onClick={() => setCreateOpen(true)}
        >
          Create token
        </Button>
      </div>

      <div className="w-full max-w-[1200px] mx-auto p-4 sm:p-6 space-y-5">
        <p className="text-[14px] text-text-secondary">
          Tokens let scripts, CI jobs and the ArchLink CLI access your account
          with limited permissions. Optional.
        </p>

        {tokenList.error && !tokenList.data ? (
          <div
            role="alert"
            className="rounded-[12px] border border-app-border bg-app-surface px-6 py-10 text-center text-[13px] text-text-secondary"
          >
            Couldn't load your tokens: {tokenList.error.detail}{" "}
            <button
              type="button"
              onClick={tokenList.reload}
              className="text-accent hover:underline"
            >
              Try again
            </button>
          </div>
        ) : !tokenList.data ? (
          <div
            aria-busy="true"
            className="rounded-[12px] border border-app-border bg-app-surface px-6 py-14 text-center text-[13px] text-text-secondary"
          >
            Loading tokens…
          </div>
        ) : tokens.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[12px] border border-app-border bg-app-surface px-6 py-14 text-center">
            <KeyRound size={24} strokeWidth={1.5} className="text-accent" />
            <h2 className="mt-3 text-[15px] font-semibold text-text-primary">
              No API tokens
            </h2>
            <p className="mt-1 max-w-sm text-[13px] text-text-secondary">
              Create a token to use the CLI or call the API from your own
              scripts.
            </p>
          </div>
        ) : (
          <div className="rounded-[12px] border border-app-border bg-app-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-app-border bg-app-bg/35 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                    <th className="py-3 pl-5 pr-3">Name</th>
                    <th className="py-3 px-3">Prefix</th>
                    <th className="py-3 px-3">Scopes</th>
                    <th className="hidden lg:table-cell py-3 px-3">Created</th>
                    <th className="hidden md:table-cell py-3 px-3">Expires</th>
                    <th className="hidden lg:table-cell py-3 px-3">
                      Last used
                    </th>
                    <th className="py-3 pl-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border text-[14px]">
                  {tokens.map((tok) => (
                    <tr
                      key={tok.id}
                      className="hover:bg-app-surface-secondary/50 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-medium text-text-primary whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <KeyRound
                            size={15}
                            strokeWidth={1.5}
                            className="text-accent shrink-0"
                          />
                          <span>{tok.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.prefix}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1.5">
                          {tok.scopes.map((sc) => (
                            <ScopeChip key={sc} scope={sc} />
                          ))}
                        </div>
                      </td>
                      <td className="hidden lg:table-cell py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.created}
                      </td>
                      <td className="hidden md:table-cell py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.expires}
                      </td>
                      <td className="hidden lg:table-cell py-3.5 px-3 text-[12px] text-text-secondary whitespace-nowrap">
                        {tok.lastUsed}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create API token"
        subtitle="Scoped personal access token for the CLI, scripts, or CI workflows"
        maxWidth="max-w-[460px]"
      >
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label
              htmlFor="token-name"
              className="block text-[13px] font-medium text-text-primary mb-1.5"
            >
              Token name
            </label>
            <input
              id="token-name"
              // biome-ignore lint/a11y/noAutofocus: first field of a dialog the user just opened
              autoFocus
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              placeholder="e.g. workstation-cli or deploy-bot"
              className={INPUT_CLASS}
            />
          </div>

          <fieldset>
            <legend className="block text-[13px] font-medium text-text-primary mb-2">
              Permissions (scopes)
            </legend>
            <div className="space-y-2.5 rounded-[10px] border border-app-border bg-app-bg/50 p-3.5">
              {AVAILABLE_SCOPES.map((sc) => (
                <Checkbox
                  key={sc.id}
                  checked={scopes.includes(sc.id)}
                  onChange={() => toggleScope(sc.id)}
                  label={sc.id}
                  monoLabel
                  description={sc.description}
                />
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="token-expiry"
              className="block text-[13px] font-medium text-text-primary mb-1.5"
            >
              Expiration
            </label>
            <select
              id="token-expiry"
              value={expiry}
              onChange={(e) => setExpiry(e.currentTarget.value)}
              className="w-full rounded-[8px] border border-app-border bg-app-bg px-3 py-2 text-[13px] text-text-primary focus:border-accent focus:outline-none"
            >
              <option value="30 days">30 days</option>
              <option value="90 days">90 days</option>
              <option value="365 days">365 days</option>
              <option value="Never">Never expire</option>
            </select>
          </div>

          {createError && (
            <p role="alert" className="text-[13px] text-error">
              {createError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!canGenerate || pending}
              aria-busy={pending || undefined}
            >
              {pending ? "Generating…" : "Generate token"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(revealedSecret)}
        onClose={() => setRevealedSecret(null)}
        title="Token created"
        maxWidth="max-w-[460px]"
      >
        {revealedSecret && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-[8px] border border-warning/35 bg-warning/10 p-3 text-[13px] text-warning">
              <AlertTriangle
                size={16}
                strokeWidth={1.75}
                className="shrink-0 mt-0.5"
              />
              <span>
                <strong className="font-semibold">
                  You won't see this again.
                </strong>{" "}
                Copy and store this token in your password manager or
                environment secrets now.
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-[8px] border border-app-border bg-app-bg p-3">
              <code className="font-mono text-[13px] text-accent break-all">
                {revealedSecret}
              </code>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={
                  copiedSecret ? (
                    <Check size={13} className="text-success" />
                  ) : (
                    <Copy size={13} />
                  )
                }
                onClick={() => {
                  void navigator.clipboard?.writeText(revealedSecret);
                  setCopiedSecret(true);
                  pushToast("API token copied to clipboard", "success");
                  setTimeout(() => setCopiedSecret(false), 1800);
                }}
              >
                {copiedSecret ? "Copied" : "Copy"}
              </Button>
            </div>

            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setRevealedSecret(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={async () => {
          if (revokeTarget) {
            const target = revokeTarget;
            const res = await revokeToken(target.id);
            if (!res.ok) {
              pushToast(`Couldn't revoke: ${res.error.detail}`, "error");
              return;
            }
            tokenList.setData(tokens.filter((t) => t.id !== target.id));
            pushToast(`Revoked token "${target.name}"`, "info");
          }
        }}
        title="Revoke API token?"
        description={
          revokeTarget
            ? `Any scripts or CLI integrations authenticating with "${revokeTarget.name}" (${revokeTarget.prefix}) will immediately fail with 401 Unauthorized.`
            : ""
        }
        confirmLabel="Revoke token"
      />
    </div>
  );
}
