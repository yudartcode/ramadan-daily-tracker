import { defineConfig } from "@playwright/test";

const PORT = 3217;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // CI installs Chromium; locally the installed Chrome is used, so nothing needs downloading.
    channel: process.env.CI ? undefined : "chrome",
    timezoneId: "Asia/Jakarta",
    locale: "id-ID",
    trace: "retain-on-failure",
  },
  // Tests the production build: run `npm run build` first.
  webServer: { command: `npm run start -- -p ${PORT}`, port: PORT },
});
