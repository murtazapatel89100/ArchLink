import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = {
  title: "Links",
  robots: { index: false, follow: false },
};

/** Static frame shown while the client shell (which reads the URL) streams in. */
function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen w-full bg-app-bg" aria-busy="true">
      <div className="hidden w-64 shrink-0 border-r border-app-border bg-app-surface md:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b border-app-border bg-app-surface/65" />
        <div className="mx-auto w-full max-w-[1200px] space-y-4 p-6">
          <div className="h-8 w-40 animate-pulse rounded-[8px] bg-app-surface-secondary" />
          <div className="h-64 animate-pulse rounded-[12px] border border-app-border bg-app-surface" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  // The shell reads the pathname (active nav item, drawer) — a runtime value — so it must sit under
  // <Suspense> for Cache Components to prerender the rest.
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
