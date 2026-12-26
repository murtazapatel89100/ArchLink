import { Suspense } from "react";
import { initials } from "@/lib/adapters";
import { getSession } from "@/lib/session";
import { NavAccount, NavAccountPlaceholder } from "./NavAccount";

// Reads the session cookie, so it renders per request; the Suspense boundary keeps the rest of the
// marketing pages prerendered.
async function SessionAccount() {
  const session = await getSession();
  const profile = session.token ? session.user : undefined;
  const expired = session.expiresAt
    ? new Date(session.expiresAt) <= new Date()
    : false;
  const user =
    profile && !expired
      ? {
          name: profile.name,
          email: profile.email,
          avatarUrl: profile.avatarUrl,
          initials: initials(profile.name, profile.email),
        }
      : null;
  return <NavAccount user={user} />;
}

export function NavAccountSlot() {
  return (
    <Suspense fallback={<NavAccountPlaceholder />}>
      <SessionAccount />
    </Suspense>
  );
}
