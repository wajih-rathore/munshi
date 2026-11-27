import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Never run `playwright install` here: use the system Chromium when there is one, else the build already in
// ~/.cache/ms-playwright. PW_CHROMIUM_PATH overrides both.
const chromium = process.env.PW_CHROMIUM_PATH ?? (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

// E2E_BASE_URL runs the suite against an existing server (e.g. the live site) and skips starting one.
const remote = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  // The specs share one server's demo state (resets, passkeys, guardian), so parallel files race each other.
  workers: 1,
  use: { baseURL: remote ?? "http://localhost:3000" },
  projects: [
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], launchOptions: { executablePath: chromium } },
    },
  ],
  // The production build, as deployed. A running server on :3000 is reused (e.g. `pnpm dev` while iterating).
  webServer: remote
    ? undefined
    : { command: "pnpm build && pnpm start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 600_000 },
});
