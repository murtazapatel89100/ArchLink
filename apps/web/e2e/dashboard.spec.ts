import { expect, signIn, test } from "./fixtures";

test("mock Google sign-in lands on the requested page", async ({ page }) => {
  await signIn(page, "/dashboard/analytics");
  await expect(page).toHaveURL(/\/dashboard\/analytics$/);
});

test("signed-in users skip the login page", async ({ page }) => {
  await signIn(page);
  await page.goto("/login");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("create a link with a custom alias and see it in the list", async ({
  page,
}) => {
  await signIn(page, "/dashboard/new");
  await page
    .locator("#create-link-url")
    .fill("https://example.com/e2e/created");
  await page.locator("#create-link-alias").fill("e2e-web");
  await page.getByRole("button", { name: /^Shorten/ }).click();
  await expect(page.getByText(/Link shortened/).first()).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByText("/e2e-web").first()).toBeVisible();
});

test("link detail shows analytics", async ({ page }) => {
  await signIn(page, "/dashboard/links/aB3xY9k");
  await expect(page.getByText("Total clicks").first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Clicks per day" })).toBeVisible();
});

test("unknown link code shows not-found state", async ({ page }) => {
  await signIn(page, "/dashboard/links/nope-nope");
  await expect(page.getByText(/not found/i).first()).toBeVisible();
});

test("filtering the links table", async ({ page }) => {
  await signIn(page);
  await page.getByLabel("Filter links by code or URL").fill("promo");
  await expect(page.getByText("/promo").first()).toBeVisible();
  await expect(page.getByText("/aB3xY9k")).toHaveCount(0);
});

test("creating an API token shows the secret once", async ({ page }) => {
  await signIn(page, "/dashboard/tokens");
  await page
    .getByRole("button", { name: /Create token/ })
    .first()
    .click();
  await page.locator("#token-name").fill("e2e-bot");
  await page.getByRole("button", { name: /Generate token/ }).click();
  await expect(page.getByText(/won.t see this again/i).first()).toBeVisible();
});

test("settings has no desktop-only sections and switches theme", async ({
  page,
}) => {
  await signIn(page, "/dashboard/settings");
  for (const gone of [
    /About/,
    /Check for updates/i,
    /Server profiles/i,
    /Launch at login/i,
  ]) {
    await expect(page.getByText(gone)).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Light", pressed: false }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
});

test("sign out returns home and locks the dashboard", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: /Sign out/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
