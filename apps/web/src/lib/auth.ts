"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./session";

// Mock authentication: "Continue with Google" just sets a cookie. Real Google OAuth goes through the
// ArchLink API (docs/adr/0013) and replaces these two actions.

export async function signInWithGoogle(formData: FormData) {
  const next = String(formData.get("next") || "/dashboard");
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "mock-session", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(
    next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard",
  );
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/");
}
