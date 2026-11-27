import { afterEach, describe, expect, it, vi } from "vitest";
import { enScreens } from "@/lib/i18n/en-screens";
import { amountInWords } from "@/lib/money";
import manifest from "../../../../public/audio/en/manifest.json";
import { calibrate, channelVerdict, saveEarSide } from "./calibration";
import { amountClips, earLines } from "./clips";
import { EAR, NO_SENSORS, isAtEar, withReading } from "./detector";

describe("channelVerdict (the calibration)", () => {
  it("names the quieter channel as the earpiece when the gap is at least 8 dB", () => {
    expect(channelVerdict(-40, -20, -70)).toEqual({ text: "Stereo: earpiece is LEFT", ear: "left", mono: false });
    expect(channelVerdict(-20, -28, -70)).toEqual({ text: "Stereo: earpiece is RIGHT", ear: "right", mono: false });
  });
  it("calls it mono when both channels are within 8 dB", () => {
    expect(channelVerdict(-20, -27.9, -70)).toMatchObject({ ear: null, mono: true, text: expect.stringMatching(/^Mono/) });
  });
  it("is inconclusive when the tone is not 6 dB above silence", () => {
    expect(channelVerdict(-66, -80, -70)).toMatchObject({ ear: null, mono: false, text: expect.stringMatching(/^Inconclusive/) });
    expect(channelVerdict(-64, -80, -70).ear).toBe("right");
  });
  it("reads its thresholds from the one EAR object", () => {
    expect(EAR).toMatchObject({ toneAboveSilence: 6, stereoGap: 8 });
  });
});

describe("calibrate (turning ear mode on)", () => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
  afterEach(() => store.clear());
  const t = enScreens.settings.ear;

  it("uses the saved earpiece side without beeping again", async () => {
    saveEarSide("left");
    const say = vi.fn(async () => {});
    expect(await calibrate(null, say)).toBe("left");
    expect(say).not.toHaveBeenCalled();
  });
  it("says what it is doing, then plainly why it can't (no sound or mic): the option stays off", async () => {
    const said: string[] = [];
    expect(await calibrate(null, async (x) => void said.push(x))).toBeNull();
    expect(said).toEqual([t.check, t.unclear]);
    expect(store.size).toBe(0);
  });
});

describe("ear detection", () => {
  const upright = withReading(NO_SENSORS, { beta: 90 });
  it("needs a wide touch or 3 touches, and an upright phone", () => {
    expect(isAtEar(withReading(upright, { touches: 1, radiusX: 25 }))).toBe(true);
    expect(isAtEar(withReading(upright, { touches: 3 }))).toBe(true);
    expect(isAtEar(withReading(upright, { touches: 2, radiusY: 24 }))).toBe(false);
    expect(isAtEar(withReading(upright, { touches: 3, beta: 20 }))).toBe(false);
    expect(isAtEar({ ...NO_SENSORS, touches: 3 })).toBe(false); // no orientation data
  });
  it("is upright from beta 50 to 130 degrees, inclusive", () => {
    const wide = withReading(NO_SENSORS, { touches: 1, radiusX: 40 });
    expect([49, 50, 130, 131].map((beta) => isAtEar({ ...wide, beta }))).toEqual([false, true, true, false]);
  });
  it("keeps peaks and counts entries into AT EAR", () => {
    let s = withReading(upright, { touches: 1, radiusX: 30, force: 0.4 });
    s = withReading(s, { touches: 0, radiusX: 0, force: 0 });
    s = withReading(s, { touches: 3 });
    expect(s).toMatchObject({ peakTouches: 3, peakRadius: 30, peakForce: 0.4, atEarCount: 2 });
  });
});

describe("clip sequencer", () => {
  const clips = manifest.clips as Record<string, { text: string }>;
  // What a clip says, in amountInWords' spelling ("seventy-two" -> "seventy two").
  const word = (id: string) => clips[id].text.toLowerCase().replace("-", " ");

  it("says 84,350 as a phone-banking line", () => {
    expect(amountClips(84350)).toEqual(["84", "thousand", "3", "hundred", "50", "rupees"]);
    expect(earLines.balance(84350)).toEqual(["your-balance-is", "84", "thousand", "3", "hundred", "50", "rupees"]);
  });

  const amounts = [
    0, 1, 2, 9, 10, 11, 19, 20, 21, 45, 99, 100, 101, 110, 120, 999, 1000, 1001, 1100, 5000, 9999, 10_000, 11_000, 12_345,
    99_999, 100_000, 100_001, 150_000, 250_500, 999_999, 1_000_000, 1_234_567, 9_999_999, 10_000_000, 12_345_678,
    100_000_000, 1_000_000_000, 0.5, 1.01, 5.5, 84_350.75, 99.99,
  ];
  it.each(amounts)("%s: every clip exists and they say exactly amountInWords", (n) => {
    const ids = amountClips(n);
    for (const id of ids) expect(clips[id], id).toBeDefined();
    expect(ids.map(word).join(" ")).toBe(amountInWords(n));
  });

  it("covers 0 to 99 as single clips", () => {
    for (let n = 0; n < 100; n++) expect(amountClips(n)[0]).toBe(String(n));
  });

  it("reads a payment back without the name (names can't be recorded), with the account's last digits", () => {
    const pay = { kind: "transfer" as const, amount: 5000, accountTail: "4321" };
    expect(earLines.readBack(pay)).toEqual(["send", "5", "thousand", "rupees", "to", "this-person", "account-ending", "4", "3", "2", "1"]);
    expect(earLines.readBack({ ...pay, kind: "bill" })).toEqual(["pay", "5", "thousand", "rupees", "account-ending", "4", "3", "2", "1"]);
    expect(earLines.paid(1)).toEqual(["you-have", "sent", "1", "rupee", "to", "this-person"]);
  });

  it("only uses clips that ship in public/audio/en", () => {
    const pay = { kind: "qr" as const, amount: 1200, accountTail: "0007" };
    for (const id of [...earLines.balance(1), ...earLines.readBack(pay), ...earLines.paid(2)]) expect(clips[id], id).toBeDefined();
  });
});
