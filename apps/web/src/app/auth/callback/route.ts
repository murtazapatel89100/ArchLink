import { type NextRequest, NextResponse } from "next/server";
import { appUrl, publicApi, unwrap } from "@/lib/api";
import { getPkce, getSession } from "@/lib/session";

// The API redirects here with a one-time code after Google (or dev) sign-in. Exchange it with the
// PKCE verifier for a session token and store that in the sealed session cookie.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const toLogin = (error: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error)}`, appUrl()),
    );

  const pkce = await getPkce();
  const { verifier, state, next } = pkce;
  pkce.destroy();

  const error = params.get("error");
  if (error) return toLogin(error);
  const code = params.get("code");
  if (!code || !verifier || !state || params.get("state") !== state)
    return toLogin("invalid_state");

  const result = await unwrap(
    publicApi().POST("/api/v1/auth/token", {
      body: { code, code_verifier: verifier, client_name: "ArchLink web" },
    }),
  );
  if (!result.ok) return toLogin(result.error.code);

  const session = await getSession();
  session.token = result.data.token;
  session.expiresAt = result.data.expires_at;
  session.user = {
    name: result.data.user.name ?? null,
    email: result.data.user.email,
    avatarUrl: result.data.user.avatar_url ?? null,
  };
  await session.save();
  return NextResponse.redirect(new URL(next || "/dashboard", appUrl()));
}
