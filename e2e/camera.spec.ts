// Camera engine (/dev/camera) and B4 screen (/dev/camera/screen) end to end, with Chromium's fake camera playing a video
// made from the demo bill
// (canvas -> MJPEG, as the camera-ocr spike did; Playwright's ffmpeg cannot write y4m).
import { type Page, chromium, expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import truth from "../public/demo/bills/bills.json";

const BILL = path.join(__dirname, "../public/demo/bills/A_english.png");
const QR = path.join(__dirname, "../public/demo/qr/test-merchant-al-madina-store-rs1200.png");

/** [frames, centreX, centreY, height, tiltDeg, blurPx] in a 720x960 frame, ~30 fps. */
type Shot = [number, number, number, number, number, number];

async function makeVideo(page: Page, image: string, shots: Shot[], out: string) {
  const src = `data:image/png;base64,${fs.readFileSync(image).toString("base64")}`;
  const frames = await page.evaluate(
    async ({ src, shots }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const [W, H] = [720, 960];
      let seed = 12345; // deterministic wood grain
      const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const table = document.createElement("canvas");
      [table.width, table.height] = [W, H];
      const tx = table.getContext("2d")!;
      const g = tx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#6a5240");
      g.addColorStop(1, "#4e3b2c");
      tx.fillStyle = g;
      tx.fillRect(0, 0, W, H);
      for (let i = 0; i < 400; i++) {
        tx.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${rnd() * 0.05})`;
        tx.fillRect(rnd() * W, rnd() * H, rnd() * W * 0.6, 1 + rnd() * 2);
      }
      const out: string[] = [];
      let n = 0;
      for (const [count, cx, cy, h, tilt, blur] of shots) {
        for (let i = 0; i < count; i++, n++) {
          const c = document.createElement("canvas");
          [c.width, c.height] = [W, H];
          const x = c.getContext("2d")!;
          x.filter = blur ? `blur(${blur}px)` : "none";
          x.drawImage(table, 0, 0);
          const j = 2 * Math.sin(n * 0.7); // hand shake
          x.translate(cx + j, cy + (blur ? 6 * Math.cos(n) : j));
          x.rotate((tilt * Math.PI) / 180);
          x.shadowColor = "rgba(0,0,0,.45)";
          x.shadowBlur = h * 0.02;
          const w = (h * img.width) / img.height;
          x.drawImage(img, -w / 2, -h / 2, w, h);
          out.push(c.toDataURL("image/jpeg", 0.85).split(",")[1]);
        }
      }
      return out;
    },
    { src, shots },
  );
  fs.writeFileSync(out, Buffer.concat(frames.map((f) => Buffer.from(f, "base64"))));
}

/** Opens `url` in a Chromium whose camera plays `shots` of `image`. */
async function openWithFakeCamera(url: string, image: string, shots: Shot[], video: string, visionReply?: object) {
  const browser = await chromium.launch({
    executablePath: process.env.PW_CHROMIUM_PATH,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${video}`],
  });
  await makeVideo(await browser.newPage(), image, shots, video); // Chromium opens the file on getUserMedia, not at launch
  const page = await (await browser.newContext({ permissions: ["camera"] })).newPage();
  // /api/vision is another agent's route; screen tests stub it so OCR's occasional "look closer" stays deterministic.
  if (visionReply) await page.route("**/api/vision", (r) => r.fulfill({ json: visionReply }));
  await page.goto(url);
  return { browser, page };
}

test("bill mode guides the user, captures, and reads the bill on the phone", async ({ baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const image = BILL;
  const shots: Shot[] = [
    [60, 140, 480, 840, 0, 0], // cut off on the left
    [60, 360, 480, 330, 0, 0], // too far
    [45, 360, 480, 840, 3, 9], // blurred
    [90, 360, 480, 840, -2, 0], // framed and sharp
  ];
  const { browser, page } = await openWithFakeCamera(`${baseURL}/dev/camera?mode=bill`, image, shots, testInfo.outputPath("bill.mjpeg"));
  try {
    const result = page.getByTestId("result");
    await expect(result).toContainText('"needsVision": false', { timeout: 90_000 });
    const prompts = (await page.getByTestId("prompts").locator("li").allTextContents()).map((p) => p.split(":")[0]);
    expect(prompts).toEqual(["move left", "move closer", "hold still", "captured"]);
    expect(JSON.parse((await result.textContent())!).bill).toEqual(truth.find((t) => t.file === "A_english.png")!.bill);
  } finally {
    await browser.close();
  }
});

test("qr mode reads the raw payload and hands it to the EMV parser", async ({ baseURL }, testInfo) => {
  const image = QR;
  const { browser, page } = await openWithFakeCamera(`${baseURL}/dev/camera?mode=qr`, image, [[60, 360, 480, 420, 0, 0]], testInfo.outputPath("qr.mjpeg"));
  try {
    const result = page.getByTestId("result");
    await expect(result).toContainText("raw: 00020101021227420010A000000736", { timeout: 30_000 });
    await expect(result).toContainText('"payeeName":"Al-Madina Store"');
    await expect(result).toContainText('"amount":1200');
  } finally {
    await browser.close();
  }
});

test("the camera screen reads a bill and hands it over on Pay", async ({ baseURL }, testInfo) => {
  test.setTimeout(120_000);
  // Too far, then framed for 10 s: a long framed stretch keeps the capture away from the video's loop point.
  const shots: Shot[] = [[90, 360, 480, 330, 0, 0], [300, 360, 480, 840, -2, 0]];
  const bill = truth.find((t) => t.file === "A_english.png")!.bill;
  const { browser, page } = await openWithFakeCamera(`${baseURL}/dev/camera/screen?mode=bill`, BILL, shots, testInfo.outputPath("screen-bill.mjpeg"), bill);
  const result = page.getByTestId("camera-result");
  try {
    await expect(page.getByText("Bill read")).toBeVisible({ timeout: 90_000 });
    await expect(page.getByRole("main")).not.toContainText(/12,?847/); // amounts are spoken, never shown
    await expect(result).toBeEmpty(); // nothing is handed over until the user chooses to pay
    await page.getByRole("button", { name: "Pay this bill" }).press("Enter"); // keyboard activation acts at once
    expect(JSON.parse((await result.textContent())!)).toEqual({ mode: "bill", bill });
  } finally {
    await browser.close();
  }
});

test("the camera screen reads a QR code, Pay hands it over, and Cancel leaves", async ({ baseURL }, testInfo) => {
  const { browser, page } = await openWithFakeCamera(`${baseURL}/dev/camera/screen?mode=qr`, QR, [[60, 360, 480, 420, 0, 0]], testInfo.outputPath("screen-qr.mjpeg"));
  const result = page.getByTestId("camera-result");
  try {
    await expect(page.getByText("Code read")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Pay", exact: true }).press("Enter");
    expect(JSON.parse((await result.textContent())!).qr).toMatchObject({ payeeName: "Al-Madina Store", amount: 1200, valid: true });
    await page.getByRole("button", { name: "Cancel" }).press("Enter");
    await expect(result).toHaveText("cancelled");
  } finally {
    await browser.close();
  }
});
