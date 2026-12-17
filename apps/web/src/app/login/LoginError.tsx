"use client";

import { useSearchParams } from "next/navigation";
import { AlertTriangle } from "@/components/icons";

const MESSAGES: Record<string, string> = {
  session_expired: "Your session expired. Sign in again to continue.",
  unreachable:
    "Can't reach the ArchLink server right now. Try again in a moment.",
  not_configured: "Sign-in isn't configured on this server yet.",
  invalid_state:
    "That sign-in attempt expired or was started in another tab. Please try again.",
  access_denied: "Sign-in was cancelled.",
  forbidden: "This account isn't allowed to sign in here.",
  email_not_allowed: "This account isn't allowed to sign in here.",
  invalid_grant:
    "That sign-in link was already used or expired. Please try again.",
};

/** Shows ?error= from a failed sign-in (set by /auth/callback or the API client). */
export function LoginError() {
  const error = useSearchParams().get("error");
  if (!error) return null;
  return (
    <p
      role="alert"
      className="mt-4 flex items-start gap-2 rounded-[8px] border border-error/30 bg-error/10 px-3 py-2 text-[12px] text-error"
    >
      <AlertTriangle size={14} strokeWidth={1.75} className="mt-px shrink-0" />
      {MESSAGES[error] ?? `Sign-in failed (${error}). Please try again.`}
    </p>
  );
}
