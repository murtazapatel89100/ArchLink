import Link from "next/link";
import {
  BarChart3,
  Clock,
  Download,
  KeyRound,
  Monitor,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "@/components/icons";
import { Comparison } from "@/components/marketing/Comparison";
import { Faq } from "@/components/marketing/Faq";
import { GuestShortenForm } from "@/components/marketing/GuestShortenForm";
import { RecentGuestLinks } from "@/components/marketing/RecentGuestLinks";
import { buttonClasses } from "@/components/ui";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Custom aliases",
    body: "Pick memorable codes like /launch instead of a random string.",
    account: true,
  },
  {
    icon: BarChart3,
    title: "Click analytics",
    body: "Clicks per day, top countries, devices and referrers for every link.",
    account: true,
  },
  {
    icon: Clock,
    title: "Expiring links",
    body: "Set an expiry date, or let guest links clean themselves up after 7 days.",
    account: false,
  },
  {
    icon: KeyRound,
    title: "API tokens & CLI",
    body: "Scoped, revocable tokens for scripts, CI and the archlink command line.",
    account: true,
  },
  {
    icon: Monitor,
    title: "Desktop app",
    body: "Native app for Linux, Windows and macOS with a shorten-clipboard shortcut.",
    account: true,
  },
  {
    icon: ShieldCheck,
    title: "Privacy first",
    body: "No IP addresses stored — just country, device type and referring site.",
    account: false,
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="dot-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full opacity-25 blur-[100px] brand-gradient"
        />
        <div className="relative mx-auto flex w-full max-w-[1200px] flex-col items-center gap-8 px-4 pb-20 pt-20 text-center sm:px-6 sm:pt-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-app-border bg-app-surface px-3 py-1 text-[12px] text-text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Open source · part of the Arch suite
          </span>
          <div>
            <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[60px]">
              Short links, <span className="brand-text">clear signals.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-relaxed text-text-secondary sm:text-[18px]">
              Shorten any URL in a second — no account needed. Sign in for free
              to keep links forever, choose your own aliases and see who clicks.
            </p>
          </div>
          <GuestShortenForm />
          <RecentGuestLinks />
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        aria-labelledby="features-heading"
        className="mx-auto w-full max-w-[1200px] scroll-mt-20 px-4 py-20 sm:px-6"
      >
        <div className="text-center">
          <h2
            id="features-heading"
            className="text-[30px] font-semibold tracking-[-0.02em] sm:text-[36px]"
          >
            Everything a link needs
          </h2>
          <p className="mt-3 text-[15px] text-text-secondary">
            Features marked{" "}
            <span className="font-medium text-accent">Account</span> need a free
            sign-in.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body, account }) => (
            <div
              key={title}
              className="arch-card-hover rounded-[14px] border border-app-border bg-app-surface p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent-muted text-accent">
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                {account && (
                  <span className="rounded-full border border-accent/30 bg-accent-muted px-2 py-0.5 text-[11px] font-medium text-accent">
                    Account
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-[15px] font-semibold">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                {body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Comparison />

      {/* Apps */}
      <section
        aria-labelledby="apps"
        className="mx-auto w-full max-w-[1200px] px-4 py-20 sm:px-6"
      >
        <h2
          id="apps"
          className="text-center text-[30px] font-semibold tracking-[-0.02em] sm:text-[36px]"
        >
          On your desktop and in your terminal
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="flex min-w-0 flex-col rounded-[14px] border border-app-border bg-app-surface p-6">
            <div className="flex items-center gap-2.5">
              <Monitor size={20} strokeWidth={1.75} className="text-accent" />
              <h3 className="text-[17px] font-semibold">Desktop app</h3>
            </div>
            <p className="mt-2 flex-1 text-[14px] leading-relaxed text-text-secondary">
              Native app for Linux, Windows and macOS. Manage links, read stats
              and shorten whatever is on your clipboard with{" "}
              <kbd className="font-mono text-text-primary">Ctrl+Shift+L</kbd>.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={site.releases}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses("primary", "md")}
              >
                <Download size={15} /> Download
              </a>
              <Link
                href="/docs/desktop-app"
                className={buttonClasses("secondary", "md")}
              >
                Learn more
              </Link>
            </div>
          </div>
          <div className="flex min-w-0 flex-col rounded-[14px] border border-app-border bg-app-surface p-6">
            <div className="flex items-center gap-2.5">
              <Terminal size={20} strokeWidth={1.75} className="text-accent" />
              <h3 className="text-[17px] font-semibold">CLI</h3>
            </div>
            <pre className="mt-3 flex-1 overflow-x-auto rounded-[10px] border border-app-border bg-app-bg p-4 font-mono text-[13px] leading-relaxed text-text-primary">
              <code>
                <span className="text-text-secondary">$ </span>archlink login
                --google{"\n"}
                <span className="text-text-secondary">$ </span>archlink shorten
                https://example.com/launch --alias promo{"\n"}
                <span className="text-accent">✓ {site.shortHost}/promo</span>{" "}
                copied to clipboard
              </code>
            </pre>
            <div className="mt-5">
              <Link
                href="/docs/cli"
                className={cn(buttonClasses("secondary", "md"))}
              >
                CLI reference
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Faq />
    </>
  );
}
