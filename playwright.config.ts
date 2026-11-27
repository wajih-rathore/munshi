import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Never run `playwright install` here: use the system Chromium when there is one, else the build already in
// ~/.cache/ms-playwright. PW_CHROMIUM_PATH overrides both.
const chromium = process.env.PW_CHROMIUM_PATH ?? (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3000" },
  projects: [
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], launchOptions: { executablePath: chromium } },
    },
  ],
  // The production build, as deployed. A running server on :3000 is reused (e.g. `pnpm dev` while iterating).
  webServer: { command: "pnpm build && pnpm start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 600_000 },
});
