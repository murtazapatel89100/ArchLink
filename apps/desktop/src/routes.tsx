import { Navigate, Route, type RouteSectionProps } from "@solidjs/router";
import { Show } from "solid-js";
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

/** Signed-in layout: sidebar + scrolling main area. Redirects to /login when signed out. */
function AppShell(props: RouteSectionProps) {
  return (
    <Show when={state.signedIn} fallback={<Navigate href="/login" />}>
      <Sidebar />
      <main class="min-w-0 flex-1 overflow-y-auto bg-app-bg">{props.children}</main>
    </Show>
  );
}

function AdminOnly(props: RouteSectionProps) {
  return (
    <Show when={state.isAdmin} fallback={<Navigate href="/links" />}>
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

export function AppRoutes() {
  return (
    <>
      <Route path="/login" component={LoginRoute} />
      <Route path="/tray" component={TrayRoute} />
      <Route path="/" component={AppShell}>
        <Route path="/" component={() => <Navigate href="/links" />} />
        <Route path="/links" component={LinksScreen} />
        <Route path="/links/:code" component={() => <LinkDetailScreen />} />
        <Route path="/new" component={CreateLinkScreen} />
        <Route path="/analytics" component={AnalyticsOverviewScreen} />
        <Route path="/tokens" component={TokensScreen} />
        <Route path="/users" component={AdminOnly}>
          <Route path="/" component={UsersScreen} />
        </Route>
        <Route path="/settings" component={SettingsScreen} />
        <Route path="*" component={() => <Navigate href="/links" />} />
      </Route>
    </>
  );
}
