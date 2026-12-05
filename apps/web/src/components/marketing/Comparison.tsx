import Link from "next/link";
import { Check, Minus } from "@/components/icons";
import { buttonClasses } from "@/components/ui";
import { cn } from "@/lib/cn";

const GUEST = [
  { ok: true, text: "No sign-in needed" },
  { ok: true, text: "Links expire after 7 days" },
  { ok: false, text: "Random codes only — no custom aliases" },
  { ok: false, text: "No click stats" },
  { ok: true, text: "Recent links stored on this device" },
];

const ACCOUNT = [
  { ok: true, text: "Sign in with Google" },
  { ok: true, text: "Unlimited links" },
  { ok: true, text: "Never expire — unless you choose a date" },
  { ok: true, text: "Custom aliases" },
  { ok: true, text: "Full analytics: clicks, countries, devices, referrers" },
  { ok: true, text: "API tokens, desktop app & CLI" },
];

function Row({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className="flex items-start gap-2.5 text-[14px]">
      {ok ? (
        <Check
          size={16}
          strokeWidth={2}
          className="mt-0.5 shrink-0 text-success"
        />
      ) : (
        <Minus
          size={16}
          strokeWidth={2}
          className="mt-0.5 shrink-0 text-text-secondary"
        />
      )}
      <span className={ok ? "text-text-primary" : "text-text-secondary"}>
        {text}
      </span>
    </li>
  );
}

export function Comparison() {
  return (
    <section
      aria-labelledby="plans"
      className="mx-auto w-full max-w-[1000px] px-4 py-20 sm:px-6"
    >
      <div className="text-center">
        <h2
          id="plans"
          className="text-[30px] font-semibold tracking-[-0.02em] sm:text-[36px]"
        >
          Start without an account. Sign in when you need more.
        </h2>
        <p className="mt-3 text-[15px] text-text-secondary">Both are free.</p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="flex flex-col rounded-[14px] border border-app-border bg-app-surface p-6">
          <h3 className="text-[18px] font-semibold">Guest</h3>
          <p className="mt-1 text-[14px] text-text-secondary">
            Quick, throwaway links.
          </p>
          <ul className="mt-5 flex-1 space-y-3">
            {GUEST.map((r) => (
              <Row key={r.text} {...r} />
            ))}
          </ul>
          <a
            href="#shorten"
            className={cn(buttonClasses("secondary", "lg"), "mt-6 w-full")}
          >
            Shorten a link
          </a>
        </div>

        <div className="relative flex flex-col rounded-[14px] border border-accent/40 bg-app-surface p-6 brand-glow">
          <span className="absolute -top-3 left-6 rounded-full brand-gradient px-2.5 py-0.5 text-[11px] font-semibold text-[#04141A]">
            Recommended
          </span>
          <h3 className="text-[18px] font-semibold">Free account</h3>
          <p className="mt-1 text-[14px] text-text-secondary">
            Everything ArchLink can do.
          </p>
          <ul className="mt-5 flex-1 space-y-3">
            {ACCOUNT.map((r) => (
              <Row key={r.text} {...r} />
            ))}
          </ul>
          <Link
            href="/login"
            className={cn(buttonClasses("primary", "lg"), "mt-6 w-full")}
          >
            Sign in free
          </Link>
        </div>
      </div>
    </section>
  );
}
