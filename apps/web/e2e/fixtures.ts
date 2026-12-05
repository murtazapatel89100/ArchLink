import { test as base, expect, type Page } from "@playwright/test";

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

/** Sign in through the mocked Google button. */
export async function signIn(page: Page, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByRole("button", { name: /Continue with Google/ }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/dashboard"));
}
