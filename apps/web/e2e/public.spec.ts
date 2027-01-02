import { API_URL, expect, test, unique } from "./fixtures";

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
  await expect(shortLink).toContainText("localhost:8810/");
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

test("guest links redirect but have no stats", async ({ page, request }) => {
  await page.goto("/");
  const target = `https://example.com/${unique("guest")}`;
  await page.locator("#guest-url").fill(target);
  await page
    .locator("#shorten")
    .getByRole("button", { name: /^Shorten/ })
    .click();
  const href = await page
    .getByLabel("Your short link")
    .getByRole("link")
    .first()
    .getAttribute("href");
  expect(href).toMatch(new RegExp(`^${API_URL}/`));
  const res = await request.get(href as string, { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toBe(target);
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
  const target = `https://example.com/${unique("persist")}`;
  await page.locator("#guest-url").fill(target);
  await page
    .locator("#shorten")
    .getByRole("button", { name: /^Shorten/ })
    .click();
  await expect(page.getByLabel("Your short link")).toBeVisible();

  await page.reload();
  const recent = page.getByRole("region", { name: /recent links/i });
  await expect(recent.getByText(target)).toBeVisible();
  await recent
    .getByRole("button", { name: "Remove from this list" })
    .first()
    .click();
  await expect(recent.getByText(target)).toHaveCount(0);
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

test("the web host serves short links and the API too", async ({ request }) => {
  const target = `https://example.com/${unique("same-host")}`;
  const created = await request.post("/api/v1/links/guest", {
    data: { url: target },
  });
  expect(created.status()).toBe(201);
  const { code } = await created.json();

  const res = await request.get(`/${code}`, { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers().location).toBe(target);
  expect(res.headers()["cache-control"]).toContain("no-store");

  const missing = await request.get("/no-such-code", { maxRedirects: 0 });
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("<html");

  const login = await request.get("/login", { maxRedirects: 0 });
  expect(login.status()).toBe(200);
});

test("privacy policy and terms are public and linked from the home page", async ({
  page,
}) => {
  await page.goto("/");
  const legal = page.getByRole("navigation", { name: "Legal" });
  await legal.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy Policy" }),
  ).toBeVisible();
  await expect(page.getByText("Limited Use requirements")).toBeVisible();

  await page.goto("/");
  await legal.getByRole("link", { name: "Terms of Service" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Terms of Service" }),
  ).toBeVisible();
});

test("the sign-in page links the terms and privacy policy", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(
    page.getByRole("link", { name: "Terms of Service" }),
  ).toHaveAttribute("href", "/terms");
  await expect(
    page.getByRole("link", { name: "Privacy Policy" }),
  ).toHaveAttribute("href", "/privacy");
});

test("pages fit the viewport without sideways scrolling", async ({ page }) => {
  for (const path of ["/", "/privacy", "/terms", "/login", "/docs"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(
      0,
    );
  }
});

test("signed out, the navbar offers only sign-in", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/login",
  );
  await expect(nav.getByRole("button", { name: "Account menu" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("link", { name: /Open dashboard/ })).toHaveCount(
    0,
  );
});

test("pages send security headers", async ({ request }) => {
  for (const path of ["/", "/docs", "/login", "/privacy"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["referrer-policy"], path).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers["permissions-policy"], path).toContain("camera=()");
  }
});
