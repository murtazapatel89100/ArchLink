"use client";

import { useSearchParams } from "next/navigation";

/** Hidden "next" field: where to go after signing in (from ?next=, defaults to the dashboard). */
export function NextField() {
  const next = useSearchParams().get("next");
  const safe =
    next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  return <input type="hidden" name="next" value={safe} />;
}
