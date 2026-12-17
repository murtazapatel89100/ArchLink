// Server-only helpers for talking to the ArchLink API.

import { createArchLinkClient } from "@archlink/api-client";
import { redirect } from "next/navigation";
import { getSession } from "./session";
import type { Result } from "./view";

export function apiUrl() {
  return (process.env.ARCHLINK_API_URL ?? "http://localhost:8000").replace(
    /\/$/,
    "",
  );
}

export function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

const noStore: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });

export function publicApi() {
  return createArchLinkClient({ baseUrl: apiUrl(), fetch: noStore });
}

/** Client authenticated with the signed-in user's session; redirects to /login without one. */
export async function sessionApi() {
  const session = await getSession();
  if (!session.token) {
    // A cookie we can't read (e.g. SESSION_SECRET rotated) would otherwise bounce between /login
    // and /dashboard in proxy.ts, which only checks that the cookie exists.
    session.destroy();
    redirect("/login?error=session_expired");
  }
  return createArchLinkClient({
    baseUrl: apiUrl(),
    credential: session.token,
    fetch: noStore,
  });
}

type FetchResult<T> = { data?: T; error?: unknown; response: Response };

/**
 * Turn an openapi-fetch call into a Result. Expected API errors become `{ ok: false }`; an expired
 * session (401) clears the cookie and sends the user to /login.
 */
export async function unwrap<T>(
  call: Promise<FetchResult<T>>,
): Promise<Result<T>> {
  let result: FetchResult<T>;
  try {
    result = await call;
  } catch {
    return {
      ok: false,
      error: {
        status: 503,
        code: "unreachable",
        detail: "Couldn't reach the ArchLink server",
      },
    };
  }
  const { data, error, response } = result;
  if (response.ok) return { ok: true, data: data as T };
  if (response.status === 401) {
    (await getSession()).destroy();
    redirect("/login?error=session_expired");
  }
  const body = (error ?? {}) as { detail?: unknown; code?: unknown };
  return {
    ok: false,
    error: {
      status: response.status,
      code: typeof body.code === "string" ? body.code : "error",
      detail:
        typeof body.detail === "string"
          ? body.detail
          : response.status === 429
            ? `Too many requests — try again in ${response.headers.get("retry-after") ?? "a few"}s`
            : "Something went wrong",
    },
  };
}
