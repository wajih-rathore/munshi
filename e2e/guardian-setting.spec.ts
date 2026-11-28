import { expect, test, type Page } from "@playwright/test";

// Run with a server already up: E2E_BASE_URL=http://localhost:3150 PW_CHROMIUM_PATH=/usr/bin/chromium pnpm e2e guardian-setting
test.use({ viewport: { width: 390, height: 844 }, baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000" });

// The demo account is shared with the specs running in parallel (never reset it here), so the saved guardian is put
// back to Wajih at once and the Munshi and guardian-page checks read a stubbed GET instead of the shared server state.
const WAJIH = { name: "Wajih", face: "f2", phone: "" };
const restore = (page: Page) => page.request.post("/api/account/guardian", { data: WAJIH });

test("a family member sets the guardian in the bank app; Munshi and the guardian page use it", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("verbi.bank.session", JSON.stringify({ signedIn: true, autoOpen: false }));
    localStorage.setItem("verbi.onboarded", "1");
  });
  await page.goto("/bank");
  await page.getByRole("link", { name: /family guard/i }).click();
  await expect(page.getByRole("heading", { name: "Family Guard" })).toBeVisible();

  await page.getByLabel("Guardian's name").fill("Sana");
  await page.locator("label", { has: page.getByLabel("Face 3") }).click();
  await page.getByLabel(/phone to call/i).fill("12345");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("#phone-hint")).toContainText("Pakistani mobile");

  await page.getByLabel(/phone to call/i).fill("0300 1234567");
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/account/guardian") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Save" }).click();
  const guardian = await (await saved).json();
  await restore(page);
  expect(guardian).toEqual({ name: "Sana", face: "f4", phone: "+923001234567" });
  await expect(page.getByRole("status")).toHaveText("Saved");
  await page.screenshot({ path: "test-results/family-card.png", fullPage: true });

  await page.route("**/api/account/guardian", (route) => route.fulfill({ json: guardian }));

  // Munshi's status row reads the saved guardian (its sentence is the screen-reader text).
  await page.goto("/verbi");
  await expect(page.getByText("Sana watches over big transfers")).toBeAttached();

  // "Call Ammi" dials the saved number.
  await page.goto("/guardian?dev=1");
  await page.getByRole("button", { name: "Simulate alert" }).click();
  await expect(page.getByRole("link", { name: "Call Ammi" })).toHaveAttribute("href", "tel:+923001234567");
});
