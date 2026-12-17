import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const API_PORT = 8810;
const API_URL = `http://localhost:${API_PORT}`;
const APP_URL = `http://localhost:${PORT}`;
// A fresh SQLite database per run; tests create their own users, links and tokens.
const DB_PATH = join(tmpdir(), "archlink-web-e2e.db");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: APP_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      // The real API (apps/api) with the local dev sign-in standing in for Google.
      command: `rm -f "${DB_PATH}" && uv run --directory ../api fastapi run --port ${API_PORT}`,
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ARCHLINK_API_KEY: "e2e-admin-key-0123456789abcdef",
        DATABASE_URL: `sqlite:///${DB_PATH}`,
        PUBLIC_BASE_URL: API_URL,
        ENVIRONMENT: "development",
        AUTH_DEV_LOGIN: "true",
        AUTH_REDIRECT_URIS: `${APP_URL}/auth/callback`,
        CORS_ORIGINS: APP_URL,
        RUN_MIGRATIONS_ON_STARTUP: "true",
        RATE_LIMIT_CREATE: "1000/minute",
        RATE_LIMIT_GUEST: "1000/minute",
        RATE_LIMIT_AUTH: "1000/minute",
      },
    },
    {
      // Test the production build: Cache Components behave differently in dev. CI builds in its own step.
      command: process.env.CI
        ? `pnpm exec next start --port ${PORT}`
        : `pnpm build && pnpm exec next start --port ${PORT}`,
      url: APP_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        ARCHLINK_API_URL: API_URL,
        APP_URL,
        SESSION_SECRET: "e2e-session-secret-0123456789abcdef0123456789",
      },
    },
  ],
});
