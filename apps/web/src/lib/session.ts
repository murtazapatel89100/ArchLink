// Server-only: sealed (encrypted) cookies via iron-session. Never import from client components.

import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { PKCE_COOKIE, SESSION_COOKIE } from "./session-cookie";

export interface SessionUser {
  name: string | null;
  email: string;
  avatarUrl: string | null;
}

export interface SessionData {
  /** The API session token (als_…). Never sent to the browser in readable form. */
  token: string;
  expiresAt: string;
  user: SessionUser;
}

export interface PkceData {
  verifier: string;
  state: string;
  next: string;
}

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const PKCE_TTL_SECONDS = 10 * 60;

function password() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters");
  }
  return secret;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: (process.env.APP_URL ?? "").startsWith("https://"),
    path: "/",
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: password(),
    cookieName: SESSION_COOKIE,
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: cookieOptions(),
  });
}

export async function getPkce() {
  return getIronSession<PkceData>(await cookies(), {
    password: password(),
    cookieName: PKCE_COOKIE,
    ttl: PKCE_TTL_SECONDS,
    cookieOptions: cookieOptions(),
  });
}
