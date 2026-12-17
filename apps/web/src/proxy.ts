import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookie";

// Route guard: the dashboard needs a session cookie, the login page doesn't. The cookie's contents are
// checked by the server actions (src/lib/api.ts), which send an invalid or expired session to /login.
export function proxy(request: NextRequest) {
  // Server actions posted from a dashboard page check the session themselves and answer with a
  // redirect the client understands; a proxy redirect here would surface as a broken response.
  if (request.headers.has("next-action")) return NextResponse.next();
  const signedIn = request.cookies.has(SESSION_COOKIE);
  const { pathname, search } = request.nextUrl;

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
  matcher: ["/dashboard/:path*", "/login"],
};
