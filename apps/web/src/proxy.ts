import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookie";

// The web app and the API can share one host: /api/* goes to the API as is, and a single path segment
// that isn't a page here is looked up as a short link. Static files (with a dot) never reach this.
const API_URL = (
  process.env.ARCHLINK_API_URL ?? "http://localhost:8000"
).replace(/\/$/, "");
const APP_ROUTES = new Set([
  "auth",
  "dashboard",
  "docs",
  "login",
  "privacy",
  "terms",
]);
// Same rule as the API's aliases and generated codes (apps/api/app/services/shortcode.py).
const SHORT_CODE = /^\/([A-Za-z0-9_-]{3,32})$/;
// The click log reads these; never forward the web session cookie.
const FORWARDED_HEADERS = [
  "user-agent",
  "referer",
  "accept-language",
  "cf-ipcountry",
  "x-vercel-ip-country",
  "x-country-code",
];

function isApiPath(pathname: string) {
  return pathname === "/health" || pathname.startsWith("/api/");
}

async function followShortLink(request: NextRequest, code: string) {
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const clientIp = request.headers.get("x-forwarded-for");
  if (clientIp) headers.set("x-forwarded-for", clientIp);

  let response: Response;
  try {
    response = await fetch(`${API_URL}/${code}`, {
      method: request.method,
      headers,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return new NextResponse("Short links are unavailable right now.", {
      status: 502,
    });
  }
  const location = response.headers.get("location");
  if (response.status === 307 && location) {
    return NextResponse.redirect(location, {
      status: 307,
      headers: { "Cache-Control": "no-store" },
    });
  }
  // Unknown or expired: fall through to this app's not-found page.
  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  // Server actions posted from a dashboard page check the session themselves and answer with a
  // redirect the client understands; a proxy redirect here would surface as a broken response.
  if (request.headers.has("next-action")) return NextResponse.next();
  const { pathname, search } = request.nextUrl;

  if (isApiPath(pathname)) {
    return NextResponse.rewrite(new URL(`${API_URL}${pathname}${search}`));
  }
  const code = SHORT_CODE.exec(pathname)?.[1];
  if (
    code &&
    !APP_ROUTES.has(code) &&
    (request.method === "GET" || request.method === "HEAD")
  ) {
    return followShortLink(request, code);
  }

  // Route guard: the dashboard needs a session cookie, the login page doesn't. The cookie's contents
  // are checked by the server actions (src/lib/api.ts), which send an invalid session to /login.
  const signedIn = request.cookies.has(SESSION_COOKIE);
  if (pathname.startsWith("/dashboard") && !signedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && signedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Next's own assets and files with an extension.
  matcher: ["/((?!_next/|.*\\.).*)"],
};
