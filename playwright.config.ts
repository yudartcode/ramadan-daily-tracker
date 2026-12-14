import { defineConfig } from "@playwright/test";

const PORT = 3217;
// Trailing slash matters: tests open relative paths such as "today/".
const BASE_URL = `http://localhost:${PORT}${process.env.NEXT_PUBLIC_BASE_PATH ?? "/ramadan-daily-tracker"}/`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: BASE_URL,
    // CI installs Chromium; locally the installed Chrome is used, so nothing needs downloading.
    channel: process.env.CI ? undefined : "chrome",
    timezoneId: "Asia/Jakarta",
    locale: "id-ID",
    trace: "retain-on-failure",
  },
  // Tests the exported site as GitHub Pages serves it: run `npm run build` first.
  webServer: { command: "npm start", env: { PORT: String(PORT) }, url: BASE_URL },
});
