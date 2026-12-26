import type { ReactNode } from "react";

/** Long-form page (privacy policy, terms) inside the marketing layout. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  /** Human-readable date of the last change, e.g. "26 December 2026". */
  updated: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-[760px] px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-[32px] font-semibold tracking-tight sm:text-[40px]">
        {title}
      </h1>
      <p className="mt-2 text-[14px] text-text-secondary">
        Last updated {updated}
      </p>
      <div className="mt-10 space-y-4 text-[15px] leading-7 text-text-primary/90 [&_a]:font-medium [&_a]:text-accent [&_a:hover]:underline [&_h2]:mt-12 [&_h2]:text-[20px] [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-text-primary [&_h3]:mt-6 [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:text-text-primary [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-text-primary [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
        {children}
      </div>
    </article>
  );
}
