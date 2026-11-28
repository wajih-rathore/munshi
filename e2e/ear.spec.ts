// Ear mode (Settings, off by default) on the production build: the balance waits for the phone to be at the ear,
// plays there from the recorded clips, and stops when the phone is lowered. AT EAR is simulated with a wide touch
// and an upright DeviceOrientation; the real-phone check is issue #36.
import { type Page, expect, test } from "@playwright/test";
import { deviceVoiceOnly } from "./device-voice";

test.use({ viewport: { width: 390, height: 844 }, baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000" });

declare global {
  interface Window {
    __spoken: string[];
    __clips: { started: number; stopped: number };
  }
}

test.beforeEach(async ({ context, request }) => {
  await deviceVoiceOnly(context);
  await context.addInitScript(() => {
    window.__spoken = [];
    speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
      window.__spoken.push(u.text);
      setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 20);
    };
    speechSynthesis.cancel = () => {};
    // Count clip playback: each recorded clip is one AudioBufferSourceNode.
    window.__clips = { started: 0, stopped: 0 };
    const { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__clips.started++;
      return start.apply(this, a);
    };
    AudioBufferSourceNode.prototype.stop = function (...a) {
      window.__clips.stopped++;
      return stop.apply(this, a);
    };
    localStorage.setItem("verbi.onboarded", "1");
    localStorage.setItem("verbi.prefs", JSON.stringify({ privacy: "private", ear: true }));
    localStorage.setItem("verbi.earSide", "left"); // what the one-time check saves on a stereo phone
  });
  await request.post("/api/demo/reset");
});

/** Cheek on the glass (a wide touch) with the phone upright, or the phone lowered (no touch, flat). */
function holdToEar(page: Page, atEar: boolean) {
  return page.evaluate((atEar) => {
    dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 0, beta: atEar ? 90 : 5, gamma: 0 }));
    const t = new Touch({ identifier: 1, target: document.body, clientX: 195, clientY: 200, radiusX: 40, radiusY: 40, force: 0.5 });
    const touches = atEar ? [t] : [];
    document.body.dispatchEvent(new TouchEvent(atEar ? "touchstart" : "touchend", { touches, changedTouches: [t], bubbles: true }));
  }, atEar);
}

test("the balance waits for the ear, plays there, stops when lowered, and never reaches the speaker", async ({ page }) => {
  await page.goto("/verbi?dev=1");
  await page.getByLabel("Utterance").fill("what is my balance");
  await page.getByRole("button", { name: "Say", exact: true }).click();

  const cover = (state: string) => page.locator(`[data-ear="${state}"]`);
  await expect(cover("waiting")).toHaveText("Hold the phone to your ear");
  await expect.poll(() => page.evaluate(() => window.__spoken)).toContain("Hold the phone to your ear to hear it.");

  await holdToEar(page, true);
  await expect(cover("playing")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__clips.started)).toBeGreaterThan(5); // "your balance is", 84, thousand...

  await holdToEar(page, false);
  await expect(cover("waiting")).toBeVisible();
  expect(await page.evaluate(() => window.__clips.stopped)).toBeGreaterThan(0);

  await holdToEar(page, true); // raised again: the line starts over and plays to the end
  await expect(cover("playing")).toBeVisible();
  await expect(page.locator("[data-ear]")).toHaveCount(0, { timeout: 15_000 });

  const spoken = await page.evaluate(() => window.__spoken);
  expect(spoken.join(" ")).not.toMatch(/eighty|84/i); // the value was never given to the loudspeaker voice
});
