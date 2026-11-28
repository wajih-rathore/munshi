// The integrated Verbi flows, end to end on the production build: real server (MockProvider, memory store), real
// passkeys (CDP virtual authenticator), utterances typed through ?dev=1. Speech is stubbed to record what Verbi says.
// SHOTS=1 also writes screenshots to docs/screens/integration/.
import { type BrowserContext, type Locator, type Page, expect, test } from "@playwright/test";
import { deviceVoiceOnly } from "./device-voice";
import { urDialogue } from "../src/lib/i18n/ur-dialogue";
import { amountInWordsUr } from "../src/lib/money";

test.use({ viewport: { width: 390, height: 844 } });
test.describe.configure({ mode: "serial" }); // one demo account on one server

declare global {
  interface Window {
    __spoken: string[];
    __notes: string[];
  }
}

/** Records every utterance instead of speaking; each "ends" after 20 ms. */
async function stubSpeech(context: BrowserContext) {
  await deviceVoiceOnly(context);
  await context.addInitScript(() => {
    window.__spoken = [];
    speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
      window.__spoken.push(u.text);
      setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 20);
    };
    speechSynthesis.cancel = () => {};
    localStorage.setItem("verbi.onboarded", "1"); // onboarding has its own tests
  });
}

/** This phone's platform authenticator (fingerprint always accepted), with a passkey enrolled at the bank. */
async function enrolPhone(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  await page.goto("/verbi?dev=1");
  const verified = await page.evaluate(async () => {
    const post = async (path: string, body: unknown = {}) =>
      (await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
    const options = await post("/api/passkey/register/options");
    const credential = (await navigator.credentials.create({ publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options) })) as PublicKeyCredential;
    return (await post("/api/passkey/register/verify", credential.toJSON())).verified;
  });
  expect(verified).toBe(true);
}

const spoken = (page: Page) => page.evaluate(() => window.__spoken);
const heardSay = (page: Page, line: RegExp) => expect.poll(() => spoken(page), { timeout: 15_000 }).toContainEqual(expect.stringMatching(line));
const balance = async (page: Page) => ((await (await page.request.get("/api/bank/summary")).json()) as { balance: number }).balance;

async function say(page: Page, text: string) {
  await page.getByLabel("Utterance").fill(text);
  await page.getByRole("button", { name: "Say", exact: true }).click();
}

/** Thumbprint: keep the pointer down past 1.5 s. */
async function hold(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  const box = (await control.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  await page.mouse.up();
}

async function shot(page: Page, name: string) {
  if (!process.env.SHOTS) return;
  const injector = page.getByLabel("Utterance").locator("xpath=ancestor::div[1]");
  await injector.evaluate((el) => (el.style.visibility = "hidden"));
  await page.screenshot({ path: `docs/screens/integration/${name}.png` });
  await injector.evaluate((el) => (el.style.visibility = ""));
}

test.beforeEach(async ({ context, request, page }) => {
  await stubSpeech(context);
  await request.post("/api/demo/reset");
  await enrolPhone(page);
  await expect(page.getByRole("button", { name: /talk to munshi/i })).toBeVisible();
});

test("(b) send five thousand to Ali Aan: read-back, thumbprint, passkey, paid", async ({ page }) => {
  await shot(page, "b2-home");
  await say(page, "what's my balance");
  await heardSay(page, /^You have eighty four thousand three hundred fifty rupees\.$/);
  await say(page, "send five thousand to Ali Aan");
  await heardSay(page, /^Send five thousand rupees to Ali Aan\. Account name .*ending 4 5 2 1\.$/i);
  await expect(page.getByRole("heading", { name: "Confirm payment?" })).toBeVisible();
  await shot(page, "b3-confirm");
  await hold(page, page.getByRole("button", { name: /hold your thumb here/i }));
  await heardSay(page, /^Done\. five thousand rupees paid to Ali Aan\.$/i);
  await expect(page.getByRole("heading", { name: "Sent" })).toBeVisible();
  await shot(page, "b3-sent");
  expect(await balance(page)).toBe(84_350 - 5000);
  // What the console shows: her words and Verbi's, and the bank's structured fields only.
  const mirror = (await (await page.request.get("/api/events?channel=mirror")).json()) as { type: string; payload: { text?: string } }[];
  expect(mirror.filter((e) => e.type === "caption").map((e) => e.payload.text)).toEqual(
    expect.arrayContaining(["send five thousand to Ali Aan", expect.stringMatching(/paid to Ali Aan/)]),
  );
});

// Urdu: the same flow with verbi.lang = "ur", spoken in Roman Urdu (typed through ?dev=1). What Munshi says and
// shows is Urdu, with amounts in Urdu words.
test("(b) in Urdu: balance, send five thousand to Ali Aan, thumbprint, paid", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("verbi.lang", "ur"));
  await page.reload();
  const surface = page.locator('[data-surface="verbi"]');
  await expect(surface).toHaveAttribute("lang", "ur");
  await expect(surface).toHaveAttribute("dir", "rtl");
  // Only names, "Munshi", "Rs" and the guardian may be in Latin script on a Munshi screen.
  const english = async () => (await page.locator("main").innerText()).replace(/Munshi|Hamza|Ali Aan|Rs/g, "").match(/[A-Za-z]{2,}/g);

  await say(page, "mera balance kitna hai");
  await heardSay(page, new RegExp(`^${urDialogue.balance(amountInWordsUr(84_350))}$`));
  expect(await english()).toBeNull();
  await say(page, "Ali Aan ko paanch hazaar bhej do");
  await heardSay(page, new RegExp(`^Ali Aan کو ${amountInWordsUr(5000)} بھیجیں۔ اکاؤنٹ کا نام .*، آخری نمبر 4 5 2 1۔$`));
  await expect(page.getByRole("heading", { name: "ادائیگی کریں؟" })).toBeVisible();
  expect(await english()).toBeNull();
  await hold(page, page.getByRole("button", { name: /یہاں انگوٹھا رکھیں/ }));
  await heardSay(page, new RegExp(`^${urDialogue.paid(amountInWordsUr(5000), "Ali Aan")}$`));
  await expect(page.getByRole("heading", { name: "بھیج دیا" })).toBeVisible();
  expect(await english()).toBeNull();
  expect(await balance(page)).toBe(84_350 - 5000);
});

// TalkBack (screen-reader mode, #30): Munshi stays silent, its lines reach TalkBack through live regions, and the
// thumbprint takes the events TalkBack sends: a double-tap (a short touch, then a click) and a double-tap and hold
// (contextmenu).
test("(b) with TalkBack: answers in live regions, no speech of its own, thumbprint by double-tap and by long press", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("verbi.selfVoicing", "off"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Talk", exact: true })).toBeVisible();
  const told = (text: string) => expect(page.getByRole("status").filter({ hasText: text })).toHaveCount(1, { timeout: 15_000 });

  await say(page, "what's my balance");
  await told("You have eighty four thousand three hundred fifty rupees.");
  await say(page, "send five thousand to Ali Aan");
  await told("Send five thousand rupees to Ali Aan.");
  await expect(page.getByRole("heading", { name: "Confirm payment?" })).toBeVisible();
  const thumb = page.getByRole("button", { name: /hold your thumb here/i });
  await expect(thumb).toHaveAccessibleDescription(/double-tap twice to sign/i);
  await thumb.tap(); // TalkBack's double-tap, delivered as a short touch plus a click: arms
  await expect(page.getByRole("button", { name: "Press again to sign" })).toBeVisible();
  await page.getByRole("button", { name: "Press again to sign" }).tap(); // the second one signs, then the passkey
  await expect(page.getByRole("heading", { name: "Sent" })).toBeVisible();
  await told("Done. five thousand rupees paid to Ali Aan.");
  expect(await balance(page)).toBe(84_350 - 5000);

  await page.getByRole("button", { name: "Done", exact: true }).click();
  await say(page, "send five thousand to Ali Aan");
  await expect(thumb).toBeVisible({ timeout: 20_000 });
  await expect(thumb).not.toHaveAttribute("aria-disabled", "true");
  await thumb.dispatchEvent("contextmenu"); // TalkBack's double-tap and hold
  await expect(page.getByRole("heading", { name: "Sent" })).toBeVisible();
  expect(await balance(page)).toBe(84_350 - 10_000);
  expect(await spoken(page)).toEqual([]); // no double speech: Munshi never used its own voice
});

test("(d) send fifty thousand to Bilal Ahmed on a call: guard pause, the guardian blocks it on their phone", async ({ page, browser }) => {
  await page.getByLabel("On a call").check();
  await say(page, "send fifty thousand to Bilal Ahmed");
  await heardSay(page, /Is someone on the phone asking you to do this\?/);
  await expect(page.getByRole("heading", { name: /on the phone asking you/i })).toBeVisible();
  await shot(page, "b5-guard-asking");
  await page.getByRole("button", { name: "No, it is my choice" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Asking Hamza" })).toBeVisible();
  await shot(page, "b5-guard-waiting");

  const son = await browser.newPage();
  await son.goto("/guardian");
  await son.getByRole("button", { name: /block transfer/i }).click({ timeout: 15_000 });
  await heardSay(page, /^Your guardian stopped this payment\. No money was sent\.$/);
  await expect(page.getByRole("heading", { name: "Hamza stopped this" })).toBeVisible();
  await shot(page, "b5-guard-blocked");
  expect(await balance(page)).toBe(84_350);
  await son.close();
});

test("(d) the guardian's phone, page in the background: a notification with no amount or name", async ({ page, browser }) => {
  const son = await browser.newPage();
  await son.context().grantPermissions(["notifications"]); // what "Turn on alerts" asks for
  await son.goto("/guardian");
  expect(await son.evaluate(() => navigator.serviceWorker.ready.then((r) => r.active?.scriptURL))).toMatch(/\/sw\.js$/);
  // Headless Chromium keeps every tab visible (a second tab or a minimised window did not hide it), so stub the
  // page into the background. showNotification is a spy.
  await son.evaluate(() => {
    window.__notes = [];
    ServiceWorkerRegistration.prototype.showNotification = async (title, options) => void window.__notes.push(`${title} ${options?.body}`);
    Object.defineProperty(document, "visibilityState", { get: () => "hidden" });
  });

  await page.getByLabel("On a call").check();
  await say(page, "send fifty thousand to Bilal Ahmed");
  await page.getByRole("button", { name: "No, it is my choice" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Asking Hamza" })).toBeVisible();

  await expect.poll(() => son.evaluate(() => window.__notes), { timeout: 15_000 }).toHaveLength(1);
  const [note] = await son.evaluate(() => window.__notes);
  expect(note).toContain("Ammi");
  expect(note).not.toMatch(/\d|rs\b|rupee|thousand|bilal|ahmed/i);
  await son.close();
});
