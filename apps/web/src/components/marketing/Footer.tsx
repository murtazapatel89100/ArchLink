import Link from "next/link";
import { ArchLogoTile } from "@/components/ui";
import { site } from "@/lib/site";

const COLUMNS: {
  title: string;
  links: { label: string; href: string; external?: boolean }[];
}[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "Docs", href: "/docs" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "API reference", href: "/docs/api" },
      { label: "CLI", href: "/docs/cli" },
      { label: "Self-hosting", href: "/docs/self-hosting" },
      { label: "GitHub", href: site.github, external: true },
    ],
  },
  {
    title: "Arch suite",
    links: [
      {
        label: "ArchCalc",
        href: "https://arch-calc-five.vercel.app",
        external: true,
      },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-app-border bg-app-surface">
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <ArchLogoTile size={24} radius={6} />
            <span className="text-[16px] font-semibold tracking-tight">
              {site.name}
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-[14px] text-text-secondary">
            {site.tagline}
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
              {col.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.external ? (
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[14px] text-text-primary/85 transition-colors hover:text-accent"
                    >
                      {l.label}
                    </a>
                  ) : (
                    <Link
                      href={l.href}
                      className="text-[14px] text-text-primary/85 transition-colors hover:text-accent"
                    >
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-app-border">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-5 text-[12px] text-text-secondary sm:px-6">
          <p>MIT · © 2026 Murtaza Hakem Patel</p>
          <nav aria-label="Legal" className="flex gap-4 sm:ml-auto">
            <Link href="/privacy" className="hover:text-accent">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-accent">
              Terms of Service
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
