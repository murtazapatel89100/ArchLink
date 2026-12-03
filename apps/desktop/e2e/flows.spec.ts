import { expect, test, visit } from "./fixtures";

test("N opens the create modal empty, and shortening adds the link", async ({ page }) => {
  await visit(page, "/links");
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const url = dialog.locator("#create-link-url");
  await expect(url).toHaveValue("");

  await url.fill("https://example.com/e2e/very/long/path");
  await dialog.locator("#create-link-alias").fill("e2e-test");
  await dialog.getByRole("button", { name: /^Shorten/ }).click();

  await expect(page.getByText(/Link shortened/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("/e2e-test").first()).toBeVisible();
});

test("taken alias is rejected", async ({ page }) => {
  await visit(page, "/new");
  await page.locator("#create-link-url").fill("https://example.com/x");
  await page.locator("#create-link-alias").fill("promo");
  await expect(page.getByText(/taken/i).first()).toBeVisible();
});

test("command palette finds a link and opens it", async ({ page }) => {
  await visit(page, "/links");
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder(/Type a command/).fill("talk-slides");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#\/links\/talk-slides$/);
});

test("filtering the links table", async ({ page }) => {
  await visit(page, "/links");
  await page.getByPlaceholder(/Filter by code or URL/).fill("promo");
  await expect(page.getByText("/promo").first()).toBeVisible();
  await expect(page.getByText("/aB3xY9k")).toHaveCount(0);
});

test("sign out returns to login, signing in returns to links", async ({ page }) => {
  await visit(page, "/links");
  await page.getByRole("button", { name: "Switch server profile" }).click();
  await page.getByRole("menuitem", { name: /Sign out/ }).click();
  await expect(page).toHaveURL(/#\/login$/);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await expect(page).toHaveURL(/#\/links$/);
});

test("sidebar collapses and expands", async ({ page }) => {
  await visit(page, "/links");
  const sidebar = page.locator("aside").first();
  await expect(sidebar).toHaveCSS("width", "256px");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(sidebar).toHaveCSS("width", "64px");
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(sidebar).toHaveCSS("width", "256px");
});

test("creating an API token shows the secret once", async ({ page }) => {
  await visit(page, "/tokens");
  await page
    .getByRole("button", { name: /Create token/ })
    .first()
    .click();
  await page.locator("#token-name").fill("e2e-bot");
  await page.getByRole("button", { name: /Generate token/ }).click();
  await expect(page.getByText("You won't see this again.")).toBeVisible();
});
