import { defineConfig } from "@playwright/test";
import { createHmac } from "node:crypto";

const PORT = 3210;
const ADMIN_USERNAME = "e2e-admin";
const ADMIN_PASSWORD = "e2e-admin-password";
const ADMIN_SESSION_SECRET = "e2e-session-secret-with-at-least-32-characters";
const expires = Date.now() + 24 * 60 * 60 * 1000;
const payload = Buffer.from(JSON.stringify({ exp: expires, role: "admin", username: ADMIN_USERNAME, v: 1 }), "utf8").toString("base64url");
const adminToken = `${payload}.${createHmac("sha256", ADMIN_SESSION_SECRET).update(payload, "utf8").digest("base64url")}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "test-results/e2e-results.json" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    locale: "uz-UZ",
    acceptDownloads: true,
    trace: "retain-on-failure",
    storageState: {
      cookies: [{ domain: "localhost", expires: Math.floor(expires / 1000), httpOnly: true, name: "dalilbox_admin_session", path: "/", sameSite: "Strict", secure: false, value: adminToken }],
      origins: [],
    },
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
    env: { ...process.env, ADMIN_PASSWORD, ADMIN_SESSION_SECRET, ADMIN_USERNAME, GEMINI_ENABLED_IN_PRODUCTION: "false" },
  },
});
