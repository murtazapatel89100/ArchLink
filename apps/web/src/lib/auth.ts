"use server";

// Sign-in through the ArchLink API broker (ADR-0013): PKCE S256, one-time code exchanged in
// /auth/callback. The API decides whether that's Google or (in development) the dev sign-in page.

import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { apiUrl, appUrl, publicApi, unwrap } from "./api";
import { getPkce, getSession } from "./session";

function base64url(buffer: Buffer) {
  return buffer.toString("base64url");
}

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function startSignIn(formData: FormData) {
  const features = await unwrap(publicApi().GET("/api/v1/auth/features"));
  if (!features.ok) redirect("/login?error=unreachable");
  const { google, dev_login, public_base_url } = features.data;
  if (!google && !dev_login) redirect("/login?error=not_configured");

  const verifier = base64url(randomBytes(48));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  const state = base64url(randomBytes(16));

  const pkce = await getPkce();
  pkce.verifier = verifier;
  pkce.state = state;
  pkce.next = safeNext(formData.get("next"));
  await pkce.save();

  // The browser goes to the API's public address (ARCHLINK_API_URL may be private).
  const url = new URL(
    `${public_base_url || apiUrl()}/api/v1/auth/google/start`,
  );
  url.searchParams.set("redirect_uri", `${appUrl()}/auth/callback`);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", state);
  if (!google) url.searchParams.set("provider", "dev");
  redirect(url.toString());
}

export async function signOut() {
  const session = await getSession();
  if (session.token) {
    const { createArchLinkClient } = await import("@archlink/api-client");
    const api = createArchLinkClient({
      baseUrl: apiUrl(),
      credential: session.token,
    });
    await api.POST("/api/v1/auth/logout").catch(() => undefined);
  }
  session.destroy();
  redirect("/");
}
