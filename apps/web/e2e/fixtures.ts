import { test as base, expect, type Page } from "@playwright/test";

export const API_URL = "http://localhost:8810";
/** Must match ARCHLINK_API_KEY in playwright.config.ts. */
export const ADMIN_KEY = "e2e-admin-key-0123456789abcdef";

// Every test fails if the page throws, logs an error, or React reports a hydration mismatch.
// Tests that expect a specific console error (e.g. a 404 document) list it in `allowedConsoleErrors`.
export const test = base.extend<{ page: Page; allowedConsoleErrors: RegExp[] }>(
  {
    allowedConsoleErrors: [[], { option: true }],
    page: async ({ page, allowedConsoleErrors }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
      page.on("console", (msg) => {
        const text = msg.text();
        if (
          msg.type() === "error" &&
          !allowedConsoleErrors.some((re) => re.test(text))
        ) {
          problems.push(`console.error: ${text}`);
        }
      });
      await use(page);
      expect(problems, "page errors / console errors").toEqual([]);
    },
  },
);

export { expect };

/** Something unique per test run, for emails and aliases (projects run in parallel). */
export function unique(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Sign in for real: the login button runs the PKCE flow against the e2e API, whose dev sign-in page
 * stands in for Google. Each call uses a new account unless `email` is given.
 */
export async function signIn(
  page: Page,
  next = "/dashboard",
  email = `${unique("e2e")}@example.com`,
) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByRole("button", { name: /Continue with Google/ }).click();
  await page.waitForURL((url) => url.pathname === "/api/v1/auth/dev");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Name").fill("E2E Tester");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(
    (url) => url.port === "3100" && url.pathname.startsWith("/dashboard"),
  );
  return email;
}
