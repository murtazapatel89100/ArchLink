import { expect, test, visit } from "./fixtures";

const screens: Array<[route: string, heading: RegExp | string]> = [
  ["/links", "Links"],
  ["/new", "Create link"],
  ["/analytics", /Analytics/],
  ["/tokens", /API tokens/i],
  ["/users", "Users"],
  ["/settings", "Settings"],
];

for (const [route, heading] of screens) {
  test(`renders ${route}`, async ({ page }) => {
    await visit(page, route);
    await expect(page.getByRole("heading", { level: 1, name: heading }).first()).toBeVisible();
  });
}

for (const code of ["aB3xY9k", "promo", "talk-slides", "q4-report"]) {
  test(`renders link detail for ${code}`, async ({ page }) => {
    await visit(page, `/links/${code}`);
    await expect(page.getByText(`go.example.com/${code}`).first()).toBeVisible();
  });
}

test("unknown link code shows not-found state", async ({ page }) => {
  await visit(page, "/links/does-not-exist");
  await expect(page.getByText(/not found/i).first()).toBeVisible();
});

test("unknown route redirects to links", async ({ page }) => {
  await visit(page, "/nowhere");
  await expect(page).toHaveURL(/#\/links$/);
});

test("sidebar navigates between screens", async ({ page }) => {
  await visit(page, "/links");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await nav.getByRole("button", { name: /Analytics/ }).click();
  await expect(page).toHaveURL(/#\/analytics$/);
  await nav.getByRole("button", { name: /Settings/ }).click();
  await expect(page).toHaveURL(/#\/settings$/);
});

test("login and tray screens render", async ({ page }) => {
  await visit(page, "/login");
  await expect(page.getByRole("heading", { name: "Sign in to ArchLink" })).toBeVisible();
  await visit(page, "/tray");
  await expect(page.getByText(/Quick Shorten/i).first()).toBeVisible();
});
