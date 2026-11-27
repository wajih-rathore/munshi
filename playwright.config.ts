import { defineConfig, devices } from "@playwright/test";

// Uses the Chromium build already in ~/.cache/ms-playwright (never run `playwright install` here).
// If the versions drift, set PW_CHROMIUM_PATH=/usr/bin/chromium.
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3000" },
  projects: [
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } },
    },
  ],
  webServer: { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true },
});
