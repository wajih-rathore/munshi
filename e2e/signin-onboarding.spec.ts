import { expect, test, type Page } from "@playwright/test";
import { deviceVoiceOnly } from "./device-voice";

// Run with a server already up: E2E_BASE_URL=http://localhost:3150 PW_CHROMIUM_PATH=/usr/bin/chromium pnpm e2e signin-onboarding
test.use({ baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000" });

// A CTAP2 platform authenticator with user verification, standing in for the phone's fingerprint sensor.
async function withFingerprint(page: Page) {
  await deviceVoiceOnly(page.context());
  await page.addInitScript(() => localStorage.getItem("verbi.selfVoicing") ?? localStorage.setItem("verbi.selfVoicing", "off"));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

const signIn = async (page: Page) => {
  await page.goto("/bank");
  await page.getByRole("button", { name: /sign in with passkey/i }).click();
  await expect(page.getByRole("link", { name: /talk to your bank/i })).toBeVisible();
};

async function holdThumb(page: Page, name: RegExp) {
  const box = (await page.getByRole("button", { name: name }).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800); // HOLD_MS is 1500
  await page.mouse.up();
}

/** Language, screen reader and welcome through to the passkey step. */
async function toPasskey(page: Page) {
  await page.goto("/dev/onboarding");
  await page.getByRole("main").waitFor();
  await page.getByText("English", { exact: true }).click();
  await expect(page.getByRole("heading", { name: /screen reader/i })).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click(); // as withFingerprint set: Munshi's own voice off
  await expect(page.getByRole("heading", { name: /welcome/i })).toBeVisible();
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.waitForTimeout(500);
  await page.mouse.up();
  await page.getByText("Earphones").click();
  await expect(page.getByRole("heading", { name: /your thumb is your signature/i })).toBeVisible();
}

/** Passkey done through to the end. */
async function fromPasskey(page: Page) {
  await expect(page.getByText("Saved")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Say a number").click();
  await expect(page.getByText("472 915")).toBeVisible();
  await expect(page.getByRole("heading", { name: /hamza/i })).toBeVisible({ timeout: 15_000 }); // the demo code pairs by itself
  await expect(page.getByRole("img", { name: /hamza/i }).or(page.getByText("Hamza").first())).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Play the sounds" }).click();
  await page.getByRole("button", { name: "Finish" }).click({ timeout: 20_000 });
  await expect(page.getByTestId("onboarding-done")).toBeVisible();
}

test("bank sign-in registers a passkey, signs in, and survives a reload", async ({ page }) => {
  await withFingerprint(page);
  const calls: string[] = [];
  page.on("response", (r) => r.request().method() === "POST" && calls.push(`${new URL(r.url()).pathname} ${r.status()}`));
  await signIn(page);
  expect(calls).toEqual([
    "/api/passkey/register/options 200",
    "/api/passkey/register/verify 200",
    "/api/passkey/login/options 200",
    "/api/passkey/login/verify 200",
  ]);
  await page.reload();
  await expect(page.getByRole("link", { name: /talk to your bank/i })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused(); // reload with a session lands on the heading
});

test("bank screens announce for TalkBack: focused heading, sign-in status, balance toggle without the amount", async ({ page }) => {
  await withFingerprint(page);
  await page.goto("/bank");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeFocused();
  await expect(page.getByRole("status")).toBeAttached(); // exists before it changes
  await page.getByRole("button", { name: /sign in with passkey/i }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const status = page.getByRole("status");
  await page.getByRole("button", { name: /hide balance/i }).click();
  await expect(status).toHaveText("Balance hidden");
  await page.getByRole("button", { name: /show balance/i }).click();
  await expect(status).toHaveText("Balance shown");
  await expect(status).not.toContainText(/\d/);
});

test("onboarding registers the passkey when the device has none", async ({ page }) => {
  await withFingerprint(page);
  await toPasskey(page);
  await holdThumb(page, /hold your thumb here/i);
  await fromPasskey(page);
});

test("onboarding only rehearses the hold after the bank sign-in registered", async ({ page }) => {
  await withFingerprint(page);
  await signIn(page);
  const registered: string[] = [];
  page.on("request", (r) => r.url().includes("/api/passkey/register") && registered.push(r.url()));
  await toPasskey(page);
  await holdThumb(page, /hold your thumb here/i);
  await fromPasskey(page);
  expect(registered).toEqual([]);
});
