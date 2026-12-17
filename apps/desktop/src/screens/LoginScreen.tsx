import { useNavigate } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import { AlertCircle, ArrowRight, Eye, EyeOff, Server, ShieldCheck } from "@/components/icons";
import { ArchLogoTile, Button } from "@/components/ui";
import { ApiError, errorMessage, live } from "@/lib/api";
import { cn } from "@/lib/cn";
import { type AuthMethod, actions, activeProfile, state } from "@/lib/store";
import { pushToast } from "@/lib/toast";

export interface LoginScreenProps {
  /** Overrides the active profile's `googleEnabled` (used by stories). */
  googleEnabled?: boolean;
  /** Start in the "Invalid or revoked token" error state (used by stories). */
  initialError?: boolean;
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 18 18" class="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

export function LoginScreen(props: LoginScreenProps) {
  const navigate = useNavigate();
  const [serverUrl, setServerUrl] = createSignal(
    () =>
      activeProfile().url || (live() ? "http://localhost:8000" : `https://${activeProfile().host}`),
  );
  const [token, setToken] = createSignal(live() ? "" : "alk_live_8xKmP4vR9zQ2wL");
  const [showToken, setShowToken] = createSignal(false);
  const [hasError, setHasError] = createSignal(() => props.initialError ?? false);
  const [errorText, setErrorText] = createSignal("Invalid or revoked token");
  const [loading, setLoading] = createSignal(false);
  const [googleLoading, setGoogleLoading] = createSignal(false);

  // Live: offer the browser sign-in unless the server is known to support neither Google nor the
  // development sign-in (the Rust side picks the provider).
  const googleEnabled = () =>
    props.googleEnabled ??
    (live()
      ? !state.features || state.features.google || state.features.dev_login
      : activeProfile().googleEnabled);
  const googleLabel = () =>
    live() && state.features && !state.features.google && state.features.dev_login
      ? "Continue with dev sign-in"
      : "Continue with Google";

  const connected = (method: AuthMethod) => {
    pushToast(`Authenticated via ${method} on ${activeProfile().host}`, "success");
    navigate("/links");
  };

  const connect = async (method: AuthMethod) => {
    if (!live()) {
      actions.signIn(method);
      connected(method);
      return;
    }
    setGoogleLoading(true);
    try {
      await actions.loginWithGoogle(serverUrl());
      connected(method);
    } catch (err) {
      pushToast(errorMessage(err), "error");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const value = token().trim();
    if (!value || value === "alk_revoked" || hasError()) {
      setErrorText("Invalid or revoked token");
      setHasError(true);
      return;
    }
    setLoading(true);
    if (!live()) {
      setTimeout(() => {
        setLoading(false);
        connect("API token");
      }, 350);
      return;
    }
    try {
      await actions.loginWithToken(serverUrl(), value);
      connected("API token");
    } catch (err) {
      setErrorText(
        err instanceof ApiError && err.status === 401
          ? "Invalid or revoked token"
          : errorMessage(err),
      );
      setHasError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="relative flex min-h-full w-full flex-col items-center justify-center bg-app-bg px-4 py-10 overflow-hidden">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute h-[420px] w-[420px] rounded-full opacity-20 blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, var(--brand-to) 0%, var(--brand-from) 55%, transparent 75%)",
        }}
      />

      <div class="relative z-10 w-full max-w-[400px] rounded-[12px] border border-app-border bg-app-surface p-6 shadow-2xl">
        <div class="flex flex-col items-center text-center">
          <ArchLogoTile size={40} radius={10} class="brand-glow" />
          <h1 class="mt-4 text-[20px] font-semibold tracking-[-0.01em] text-text-primary">
            Sign in to ArchLink
          </h1>
          <p class="mt-1 text-[13px] text-text-secondary">
            Connect to your self-hosted URL shortener
          </p>
        </div>

        <div class="mt-6 space-y-4">
          <div>
            <label
              for="login-server"
              class="block text-[12px] font-medium text-text-secondary mb-1.5"
            >
              Server
            </label>
            <div class="relative flex items-center">
              <Server
                size={15}
                strokeWidth={1.5}
                class="pointer-events-none absolute left-3 text-text-secondary"
              />
              <input
                id="login-server"
                type="url"
                value={serverUrl()}
                onInput={(e) => setServerUrl(e.currentTarget.value)}
                placeholder="https://go.example.com"
                class="w-full rounded-[8px] border border-app-border bg-app-bg pl-9 pr-3 py-2 font-mono text-[13px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none transition-colors"
              />
            </div>
          </div>

          <Show when={googleEnabled()}>
            <button
              type="button"
              onClick={() => connect("Google")}
              disabled={googleLoading()}
              class="flex h-9 w-full items-center justify-center gap-2.5 rounded-[8px] bg-white px-4 text-[14px] font-medium text-[#09090B] border border-black/10 hover:bg-neutral-100 active:scale-[0.99] transition-all cursor-pointer shadow-xs"
            >
              <GoogleLogo />
              <span>{googleLoading() ? "Waiting for the browser…" : googleLabel()}</span>
            </button>

            <div class="relative flex items-center py-0.5">
              <div class="flex-grow border-t border-app-border" />
              <span class="mx-3 shrink-0 text-[12px] text-text-secondary">or</span>
              <div class="flex-grow border-t border-app-border" />
            </div>
          </Show>

          <form onSubmit={handleSubmit} class="space-y-3.5">
            <div>
              <label
                for="login-token"
                class="block text-[12px] font-medium text-text-secondary mb-1.5"
              >
                API token or admin key
              </label>
              <div class="relative flex items-center">
                <input
                  id="login-token"
                  type={showToken() ? "text" : "password"}
                  value={token()}
                  onInput={(e) => {
                    setToken(e.currentTarget.value);
                    if (hasError()) setHasError(false);
                  }}
                  placeholder="alk_…"
                  aria-invalid={hasError() ? "true" : "false"}
                  class={cn(
                    "w-full rounded-[8px] border bg-app-bg pl-3 pr-9 py-2 font-mono text-[13px] text-text-primary placeholder:text-text-secondary focus:outline-none transition-colors",
                    hasError()
                      ? "border-error focus:border-error"
                      : "border-app-border focus:border-accent",
                  )}
                />
                <button
                  type="button"
                  aria-label={showToken() ? "Hide token" : "Show token"}
                  onClick={() => setShowToken((v) => !v)}
                  class="absolute right-2.5 text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  <Show when={showToken()} fallback={<Eye size={15} strokeWidth={1.5} />}>
                    <EyeOff size={15} strokeWidth={1.5} />
                  </Show>
                </button>
              </div>

              <Show when={hasError()}>
                <div
                  role="alert"
                  class="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-error"
                >
                  <AlertCircle size={14} strokeWidth={1.75} class="shrink-0" />
                  <span>{errorText()}</span>
                </div>
              </Show>
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={loading()}
              rightIcon={<ArrowRight size={15} strokeWidth={2} />}
              class="w-full"
            >
              Sign in
            </Button>
          </form>

          <div class="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-text-secondary">
            <ShieldCheck size={13} strokeWidth={1.5} class="text-accent shrink-0" />
            <span>Tokens are stored in your OS keychain.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
