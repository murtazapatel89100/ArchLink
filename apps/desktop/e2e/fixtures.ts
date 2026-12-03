import { test as base, expect, type Page } from "@playwright/test";

// Every test fails if the page logs an error, throws, or emits a Solid dev diagnostic
// (e.g. STRICT_READ_UNTRACKED — a value read where it can never update).
const SOLID_DIAGNOSTIC = /^\[[A-Z_]{4,}\]/;

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      const text = msg.text();
      if (msg.type() === "error" || SOLID_DIAGNOSTIC.test(text))
        problems.push(`${msg.type()}: ${text}`);
    });
    await use(page);
    expect(problems, "console errors / Solid diagnostics").toEqual([]);
  },
});

export { expect };

/** Open a hash route and wait for the app shell. */
export async function visit(page: Page, route: string) {
  await page.goto(`/#${route}`);
  await expect(page.getByText("ArchLink").first()).toBeVisible();
}
