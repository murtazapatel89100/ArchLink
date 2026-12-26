import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `What ${site.name} collects, why, and the choices you have.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="26 December 2026">
      <p>
        This policy explains what the hosted {site.name} service at{" "}
        <a href={site.url}>archlink.murtazapatel.dev</a> collects, why, and the
        choices you have. {site.name} is run by Murtaza Hakem Patel (“we”,
        “us”). If you run your own copy of {site.name}, whoever runs that copy
        is responsible for it and this policy doesn’t apply.
      </p>
      <p>
        Questions or requests:{" "}
        <a href="mailto:privacy@murtazapatel.dev">privacy@murtazapatel.dev</a>.
      </p>

      <h2>What we collect</h2>

      <h3>When you sign in with Google</h3>
      <p>
        Google shares your <strong>email address</strong>, your{" "}
        <strong>name</strong>, your <strong>profile photo URL</strong> and a
        stable account identifier. We never see your Google password, and we
        request no other access to your Google account (scopes{" "}
        <code>openid</code>, <code>email</code> and <code>profile</code> only).
        We also record when your account was created and when you last signed
        in.
      </p>

      <h3>Links you create</h3>
      <p>
        For each short link we store the destination URL, its short code, when
        it was created, when it expires (if it does) and, for signed-in users,
        which account owns it. Links made without signing in (guest links)
        aren’t tied to any account and stop working after{" "}
        {site.guestLinkTtlDays} days.
      </p>

      <h3>Clicks on short links</h3>
      <p>
        When someone opens a short link we record, for its owner’s statistics:
      </p>
      <ul>
        <li>the time of the click,</li>
        <li>
          the visitor’s country, estimated from the network request (the IP
          address is used for this at the moment of the click and is{" "}
          <strong>not stored</strong>),
        </li>
        <li>
          the type of device (desktop, mobile, tablet or bot), derived from the
          browser’s user-agent, which is <strong>not stored</strong>,
        </li>
        <li>
          the website the visitor came from, reduced to its domain name (for
          example <code>news.ycombinator.com</code>), or “direct”.
        </li>
      </ul>
      <p>
        We don’t set cookies on people who open short links, and we don’t build
        profiles of visitors across links.
      </p>

      <h3>API tokens</h3>
      <p>
        If you create API tokens, we store a name, the permissions you chose,
        when it expires and when it was last used. The token itself is stored
        only as a one-way hash; we can’t read it back.
      </p>

      <h3>Cookies and local storage</h3>
      <ul>
        <li>
          <strong>Session cookie</strong> (<code>archlink_session</code>):
          encrypted, HttpOnly, keeps you signed in for up to 30 days.
        </li>
        <li>
          <strong>Sign-in cookie</strong>: encrypted, lasts 10 minutes, protects
          the Google sign-in step against tampering.
        </li>
        <li>
          <strong>Your browser’s local storage</strong> remembers the guest
          links you made on this device and display preferences. It never leaves
          your device.
        </li>
      </ul>
      <p>
        We use no advertising or third-party analytics cookies, and no tracking
        scripts.
      </p>

      <h3>Server logs</h3>
      <p>
        Our hosting providers keep short-lived technical logs of requests
        (including IP addresses) to run and protect the service.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>
          to sign you in and keep your links and statistics in your account,
        </li>
        <li>to redirect short links and show their owners click statistics,</li>
        <li>
          to prevent abuse: rate limits, removing links that point to phishing,
          malware or spam, and disabling accounts that create them,
        </li>
        <li>to keep the service secure and working.</li>
      </ul>
      <p>
        We don’t sell your data, use it for advertising, or share it with anyone
        except the service providers below.
      </p>

      <h2>Google user data</h2>
      <p>
        {site.name} uses the information it receives from Google (your email,
        name and profile photo) only to create and identify your account and to
        show who is signed in. It isn’t shared with third parties, used for
        advertising, or used to train AI models. {site.name}’s use and transfer
        of information received from Google APIs to any other app adheres to the{" "}
        <a
          href="https://developers.google.com/terms/api-services-user-data-policy"
          target="_blank"
          rel="noreferrer"
        >
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2>Service providers</h2>
      <p>
        These companies process data on our behalf, only to run the service:
      </p>
      <ul>
        <li>
          <strong>Vercel</strong>: hosts the website (United States).
        </li>
        <li>
          <strong>FastAPI Cloud</strong>: runs the {site.name} API.
        </li>
        <li>
          <strong>Neon</strong>: hosts the database (AWS, United States).
        </li>
        <li>
          <strong>Google</strong>: sign-in.
        </li>
      </ul>
      <p>
        This means your data is stored and processed in the United States and
        possibly other countries where these providers operate.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          Your account, links, statistics and tokens: until you delete them or
          your account.
        </li>
        <li>
          Deleting a link deletes its click statistics. Deleting your account
          (Dashboard → Settings) deletes your profile, links, statistics and
          tokens immediately.
        </li>
        <li>
          Expired guest links stop working but stay on file so their short code
          isn’t reused.
        </li>
        <li>Sign-in sessions expire after 30 days.</li>
      </ul>

      <h2>Your choices and rights</h2>
      <p>
        You can see your links and statistics in the dashboard, delete any link,
        revoke tokens, and delete your account at any time. You can also email{" "}
        <a href="mailto:privacy@murtazapatel.dev">privacy@murtazapatel.dev</a>{" "}
        to ask for a copy of your data, a correction, or deletion; we’ll answer
        within 30 days. Depending on where you live (for example under the GDPR
        in the EU/UK or the DPDP Act in India) you may have further rights,
        including to complain to your data protection authority. You can also
        remove {site.name}’s access in your{" "}
        <a
          href="https://myaccount.google.com/connections"
          target="_blank"
          rel="noreferrer"
        >
          Google account settings
        </a>
        .
      </p>

      <h2>Security</h2>
      <p>
        Traffic is encrypted with HTTPS, session cookies are encrypted, and API
        tokens and sessions are stored only as hashes. To report a
        vulnerability, see our{" "}
        <a href={`${site.github}/security/policy`}>security policy</a>.
      </p>

      <h2>Children</h2>
      <p>
        {site.name} isn’t meant for children under 13 (or under the age of
        digital consent where you live), and we don’t knowingly collect their
        data.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, we’ll update the date above; for significant
        changes we’ll also post a notice on the website before they take effect.
        See also our <Link href="/terms">Terms of Service</Link>.
      </p>
    </LegalPage>
  );
}
