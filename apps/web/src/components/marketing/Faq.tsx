import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown } from "@/components/icons";

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "Is it free?",
    a: "Yes. Guest links and accounts are both free. There are no paid plans.",
  },
  {
    q: "Do guest links have stats?",
    a: "No. Click analytics — totals, clicks per day, countries, devices and referrers — are only available on links created while signed in.",
  },
  {
    q: "What happens after 7 days?",
    a: "A guest link stops redirecting and visitors see a “link expired” page. Sign in to create links that never expire, or pick your own expiry date.",
  },
  {
    q: "Can I self-host ArchLink?",
    a: (
      <>
        Yes — ArchLink is open source (MIT). Run the API on your own server and
        point the desktop app or CLI at it. See the{" "}
        <Link href="/docs/self-hosting" className="text-accent hover:underline">
          self-hosting guide
        </Link>
        .
      </>
    ),
  },
  {
    q: "What data do you store?",
    a: (
      <>
        For each link: the target URL, its code and expiry. For each click:
        time, country, device type and referring site. IP addresses are never
        stored. Details in{" "}
        <Link
          href="/docs/privacy-security"
          className="text-accent hover:underline"
        >
          privacy &amp; security
        </Link>
        .
      </>
    ),
  },
];

export function Faq() {
  return (
    <section
      aria-labelledby="faq"
      className="mx-auto w-full max-w-[760px] px-4 py-20 sm:px-6"
    >
      <h2
        id="faq"
        className="text-center text-[30px] font-semibold tracking-[-0.02em]"
      >
        Questions
      </h2>
      <div className="mt-8 divide-y divide-app-border overflow-hidden rounded-[14px] border border-app-border bg-app-surface">
        {FAQ.map((item) => (
          <details key={item.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium text-text-primary hover:bg-app-surface-secondary/50 [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                size={16}
                strokeWidth={1.75}
                className="shrink-0 text-text-secondary transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="px-5 pb-4 text-[14px] leading-relaxed text-text-secondary">
              {item.a}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
