import { expect, test } from "./fixtures";

test("landing page renders hero, features, comparison and FAQ", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const id of ["shorten", "features", "plans", "faq"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
});

test("guest can shorten a link: 7-day expiry, no stats", async ({ page }) => {
  await page.goto("/");
  await page.locator("#guest-url").fill("https://example.com/a/very/long/link");
  await page
    .locator("#shorten")
    .getByRole("button", { name: /^Shorten/ })
    .click();

  const shortLink = page.getByLabel("Your short link");
  await expect(shortLink).toContainText("l.murtazapatel.dev/");
  await expect(
    page
      .locator("#shorten")
      .getByText(/7 days/)
      .first(),
  ).toBeVisible();
  await expect(
    page.locator("#shorten").getByText(/stats/i).first(),
  ).toBeVisible();
});

test("guest URL is validated", async ({ page }) => {
  await page.goto("/");
  await page.locator("#guest-url").fill("not a url");
  await page
    .locator("#shorten")
    .getByRole("button", { name: /^Shorten/ })
    .click();
  await expect(page.locator("#guest-url-error")).toBeVisible();
});

test("recent guest links persist across reloads on this device", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#guest-url").fill("https://example.com/persist-me");
  await page
    .locator("#shorten")
    .getByRole("button", { name: /^Shorten/ })
    .click();
  await expect(page.getByLabel("Your short link")).toBeVisible();

  await page.reload();
  await expect(
    page.getByText("https://example.com/persist-me").first(),
  ).toBeVisible();
});

test("docs index and a nested page render", async ({ page }) => {
  await page.goto("/docs");
  await expect(
    page.getByRole("heading", { level: 1, name: "Introduction" }),
  ).toBeVisible();
  await page.goto("/docs/guest-links");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/7 days/).first()).toBeVisible();
});

test.describe("unknown docs page", () => {
  // Once Next has cached the not-found result it serves a real 404 status, which the browser logs.
  test.use({ allowedConsoleErrors: [/status of 404/] });

  test("shows not-found and is noindex", async ({ page }) => {
    // On the first request partial prerendering streams the shell before notFound(), so Next marks the
    // page noindex instead of sending a 404 status; later requests get the cached 404.
    await page.goto("/docs/does-not-exist");
    await expect(page.getByText(/404|not found/i).first()).toBeVisible();
    await expect(
      page.locator('meta[name="robots"][content="noindex"]').first(),
    ).toBeAttached();
  });
});

test("dashboard requires sign-in", async ({ page }) => {
  await page.goto("/dashboard/analytics");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fanalytics/);
  await expect(
    page.getByRole("button", { name: /Continue with Google/ }),
  ).toBeVisible();
});
