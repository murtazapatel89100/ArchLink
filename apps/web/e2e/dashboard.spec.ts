import { ADMIN_KEY, API_URL, expect, signIn, test, unique } from "./fixtures";

test("sign-in lands on the requested page", async ({ page }) => {
  await signIn(page, "/dashboard/analytics");
  await expect(page).toHaveURL(/\/dashboard\/analytics$/);
  await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();
});

test("signed-in users skip the login page", async ({ page }) => {
  await signIn(page);
  await page.goto("/login");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test.describe("invalid session", () => {
  // A sidebar prefetch racing the redirect can land on /login, which Next logs as a 404 resource.
  test.use({ allowedConsoleErrors: [/status of 404/] });

  test("a tampered session cookie sends you back to sign in", async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: "archlink_session",
        value: "garbage",
        url: "http://localhost:3100",
      },
    ]);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?error=session_expired/);
    await expect(page.getByText(/session expired/i)).toBeVisible();
  });
});

test("create an alias, follow it, and see the click", async ({
  page,
  request,
}) => {
  const alias = unique("e2e").slice(0, 32);
  const target = `https://example.com/${alias}`;
  await signIn(page, "/dashboard/new");
  await page.locator("#create-link-url").fill(target);
  await page.locator("#create-link-alias").fill(alias);
  await page.getByRole("button", { name: /^Shorten/ }).click();
  await expect(page.getByText(/Short link ready/)).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByText(`/${alias}`).first()).toBeVisible();

  const res = await request.get(`${API_URL}/${alias}`, { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toBe(target);

  await page.goto(`/dashboard/links/${alias}`);
  await expect(async () => {
    await page.reload();
    await expect(page.getByText("All-time redirects")).toBeVisible({
      timeout: 2_000,
    });
  }).toPass({ timeout: 15_000 });
  await expect(
    page
      .getByText("All-time redirects")
      .locator("xpath=preceding-sibling::div[1]"),
  ).toHaveText("1");
  await expect(page.getByRole("img", { name: "Clicks per day" })).toBeVisible();
});

test("a taken alias is reported", async ({ page, request }) => {
  // Someone else (here: the admin key) already owns the alias.
  const alias = unique("dup").slice(0, 32);
  const res = await request.post(`${API_URL}/api/v1/links`, {
    headers: { "X-API-Key": ADMIN_KEY },
    data: { url: "https://example.com/first", alias },
  });
  expect(res.status()).toBe(201);

  await signIn(page, "/dashboard/new");
  await page.locator("#create-link-url").fill("https://example.com/second");
  await page.locator("#create-link-alias").fill(alias);
  await page.getByRole("button", { name: /^Shorten/ }).click();
  await expect(page.getByText(/409 — taken/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Shorten/ })).toBeDisabled();
});

test("unknown link code shows not-found state", async ({ page }) => {
  await signIn(page, "/dashboard/links/nope-nope");
  await expect(page.getByText(/not found/i).first()).toBeVisible();
});

test("filtering the links table", async ({ page }) => {
  await signIn(page, "/dashboard/new");
  for (const alias of [unique("alpha"), unique("beta")]) {
    await page.locator("#create-link-url").fill(`https://example.com/${alias}`);
    await page.locator("#create-link-alias").fill(alias.slice(0, 32));
    await page.getByRole("button", { name: /^Shorten/ }).click();
    await page.getByRole("button", { name: /Create another/ }).click();
  }
  await page.goto("/dashboard");
  await expect(page.getByText(/^\/alpha-/)).toBeVisible();
  await page.getByLabel("Filter links by code or URL").fill("beta");
  await expect(page.getByText(/^\/beta-/)).toBeVisible();
  await expect(page.getByText(/^\/alpha-/)).toHaveCount(0);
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
  const secret = await page
    .getByRole("dialog")
    .getByText(/^alk_/)
    .textContent();
  expect(secret).toMatch(/^alk_\S{20,}/);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("cell", { name: "e2e-bot" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("cell", { name: "e2e-bot" })).toBeVisible();
  await expect(page.getByText(secret as string)).toHaveCount(0);
});

test("settings has no desktop-only sections and switches theme", async ({
  page,
}) => {
  const email = await signIn(page, "/dashboard/settings");
  await expect(page.getByText(email)).toBeVisible();
  for (const gone of [
    /About/,
    /Check for updates/i,
    /Server profiles/i,
    /Launch at login/i,
    /demo data/i,
  ]) {
    await expect(page.getByText(gone)).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Light", pressed: false }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
});

test("deleting the account removes its links", async ({ page }) => {
  const alias = unique("gone").slice(0, 32);
  const email = await signIn(page, "/dashboard/new");
  await page.locator("#create-link-url").fill("https://example.com/gone");
  await page.locator("#create-link-alias").fill(alias);
  await page.getByRole("button", { name: /^Shorten/ }).click();
  await expect(page.getByText(/Short link ready/)).toBeVisible();

  await page.goto("/dashboard/settings");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete account" })
    .click();
  await expect(page).toHaveURL(/\/(\?account=deleted)?$/);

  // Signing in again with the same email starts a fresh, empty account.
  await signIn(page, "/dashboard", email);
  await expect(page.getByText("No links yet")).toBeVisible();
});

test("sign out returns home and locks the dashboard", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: /Sign out/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("signed in, the home page shows a profile menu with dashboard and log out", async ({
  page,
}) => {
  const email = await signIn(page);
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Sign in" })).toHaveCount(0);

  await nav.getByRole("button", { name: "Account menu" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByText(email)).toBeVisible();
  await menu.getByRole("menuitem", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/");
  await nav.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(nav.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
