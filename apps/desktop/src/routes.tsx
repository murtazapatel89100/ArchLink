import { createRouter, hashHistory, useNavigate } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { onSettled, Show } from "solid-js";
import { Sidebar } from "@/components/shell";
import { state } from "@/lib/store";
import { AnalyticsOverviewScreen } from "@/screens/AnalyticsOverviewScreen";
import { CreateLinkScreen } from "@/screens/CreateLinkScreen";
import { LinkDetailScreen } from "@/screens/LinkDetailScreen";
import { LinksScreen } from "@/screens/LinksScreen";
import { LoginScreen } from "@/screens/LoginScreen";
import { SettingsScreen } from "@/screens/SettingsScreen";
import { TokensScreen } from "@/screens/TokensScreen";
import { TrayPopoverScreen } from "@/screens/TrayPopoverScreen";
import { UsersScreen } from "@/screens/UsersScreen";

/** Replaces the current history entry once mounted (router 2 has no <Navigate>). */
function Redirect(props: { href: string }) {
  const navigate = useNavigate();
  onSettled(() => navigate(props.href, { replace: true }));
  return null;
}

/** Signed-in layout: sidebar + scrolling main area. Redirects to /login when signed out. */
function AppShell(props: { children?: JSX.Element }) {
  return (
    <Show when={state.signedIn} fallback={<Redirect href="/login" />}>
      <Sidebar />
      <main class="min-w-0 flex-1 overflow-y-auto bg-app-bg">{props.children}</main>
    </Show>
  );
}

function AdminOnly(props: { children?: JSX.Element }) {
  return (
    <Show when={state.isAdmin} fallback={<Redirect href="/links" />}>
      {props.children}
    </Show>
  );
}

function LoginRoute() {
  return (
    <main class="min-w-0 flex-1 overflow-y-auto bg-app-bg">
      <LoginScreen />
    </main>
  );
}

function TrayRoute() {
  return (
    <main class="flex min-w-0 flex-1 items-center justify-center overflow-y-auto bg-app-bg p-6">
      <TrayPopoverScreen />
    </main>
  );
}

export const Router = createRouter({
  // Hash history: the app is served from Tauri's custom protocol, where only the index is a real file.
  history: hashHistory(),
  routes: [
    { path: "/login", component: LoginRoute },
    { path: "/tray", component: TrayRoute },
    {
      path: "/",
      component: AppShell,
      children: [
        { path: "/", component: () => <Redirect href="/links" /> },
        { path: "/links", component: LinksScreen },
        { path: "/links/:code", component: () => <LinkDetailScreen /> },
        { path: "/new", component: CreateLinkScreen },
        { path: "/analytics", component: AnalyticsOverviewScreen },
        { path: "/tokens", component: TokensScreen },
        {
          path: "/users",
          component: AdminOnly,
          children: [{ path: "/", component: UsersScreen }],
        },
        { path: "/settings", component: SettingsScreen },
        { path: "*rest", component: () => <Redirect href="/links" /> },
      ],
    },
  ],
});
