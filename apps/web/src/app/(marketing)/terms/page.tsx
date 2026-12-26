import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `The rules for using the hosted ${site.name} service.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="26 December 2026">
      <p>
        These terms cover the hosted {site.name} service at{" "}
        <a href={site.url}>archlink.murtazapatel.dev</a>, including its website,
        API, desktop app and command-line tool when they connect to it. It’s run
        by Murtaza Hakem Patel (“we”, “us”). By creating a link or signing in,
        you agree to these terms. The {site.name} source code is separately
        licensed under the{" "}
        <a href={`${site.github}/blob/main/LICENSE`}>MIT License</a>; these
        terms don’t limit what that license lets you do with the code.
      </p>

      <h2>The service</h2>
      <p>
        {site.name} turns long URLs into short links and shows their owners
        click statistics. Anyone can create a guest link without signing in;
        guest links expire after {site.guestLinkTtlDays} days and have no
        statistics. Signing in with a Google account is free and adds unlimited
        links, custom aliases, expiry dates, statistics and API tokens. We may
        change, add or remove features, and we may set reasonable usage limits
        (for example rate limits) to keep the service fair and running.
      </p>

      <h2>Your account</h2>
      <p>
        You must be old enough to agree to these terms where you live, and at
        least 13. Keep your account and API tokens secure; you’re responsible
        for what’s done with them. You can delete your account at any time in
        Dashboard → Settings.
      </p>

      <h2>Acceptable use</h2>
      <p>Don’t use {site.name} to create or share links that:</p>
      <ul>
        <li>lead to phishing, malware, scams or other fraud,</li>
        <li>
          send spam or disguise where a link really goes in order to deceive,
        </li>
        <li>
          lead to content that is illegal, sexually exploits minors, harasses or
          threatens people, or infringes others’ rights,
        </li>
        <li>evade blocks, bans or another service’s security measures.</li>
      </ul>
      <p>
        Also don’t try to break, overload or get around the security of the
        service, or access other people’s links, statistics or accounts.
      </p>
      <p>
        We may remove any link and suspend or delete any account that breaks
        these rules, without notice. To report a harmful link, email{" "}
        <a href="mailto:abuse@murtazapatel.dev">abuse@murtazapatel.dev</a> with
        the short link.
      </p>

      <h2>Your content</h2>
      <p>
        You keep all rights to the links you create. You give us permission to
        store them, redirect visitors through them and show you their
        statistics, which is what’s needed to run the service. You’re
        responsible for the links you create and for having the right to share
        what they point to.
      </p>

      <h2>Privacy</h2>
      <p>
        Our <Link href="/privacy">Privacy Policy</Link> explains what we collect
        and how we use it.
      </p>

      <h2>Availability and changes</h2>
      <p>
        {site.name} is a free service. We aim to keep it running, but we don’t
        promise it will always be available, error-free, or that links and
        statistics will never be lost. We may stop the service; if we do, we’ll
        give reasonable notice on the website where we can, so you can export
        your links (the API and CLI list them all) or move them. You can always
        run your own copy (see{" "}
        <Link href="/docs/self-hosting">self-hosting</Link>).
      </p>

      <h2>Disclaimer</h2>
      <p>
        The service is provided “as is” and “as available”, without warranties
        of any kind, express or implied, including fitness for a particular
        purpose and non-infringement. We don’t control and aren’t responsible
        for the websites short links point to.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent the law allows, we aren’t liable for any indirect,
        incidental, special or consequential damages, or for lost profits, data
        or goodwill, arising from your use of the service. Our total liability
        for any claim relating to the service is limited to the amount you paid
        us for it in the past 12 months (which, for the free service, is
        nothing). Nothing in these terms limits liability that can’t be limited
        by law.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We may update these terms. We’ll change the date above, and for
        significant changes we’ll post a notice on the website before they take
        effect. If you keep using {site.name} after that, you accept the updated
        terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms:{" "}
        <a href="mailto:privacy@murtazapatel.dev">privacy@murtazapatel.dev</a>.
      </p>
    </LegalPage>
  );
}
