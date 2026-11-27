import { describe, expect, it } from "vitest";
import { EARCONS, earconLength } from "./earcons";
import { HAPTICS } from "./haptics";
import { clampRate, pickVoice, VOICE_PREFS } from "./tts";

describe("earcons", () => {
  const tones = Object.values(EARCONS).flat();

  it("keep fundamentals between 196 and 1050 Hz (phone speakers, older ears)", () => {
    for (const f of tones.flatMap((t) => [t.f, t.to ?? t.f])) {
      expect(f).toBeGreaterThanOrEqual(196);
      expect(f).toBeLessThanOrEqual(1050);
    }
  });

  it("use triangle under 300 Hz so harmonics survive a phone speaker", () => {
    for (const t of tones) if (Math.min(t.f, t.to ?? t.f) < 300) expect(t.wave).toBe("triangle");
  });

  it("report their length so speech can start 80 ms after", () => {
    expect(earconLength("cancelled")).toBe(220);
    expect(earconLength("success")).toBe(500);
  });
});

describe("haptics", () => {
  it("the hold pattern lasts about the 1500 ms hold", () => {
    const total = HAPTICS.hold.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(1400);
    expect(total).toBeLessThanOrEqual(1600);
  });
});

describe("voice choice", () => {
  const v = (lang: string, localService = false) => ({ lang, localService });

  it("prefers en-IN, then en-GB, then en-US, then any English", () => {
    expect(pickVoice([v("en-US"), v("en-GB"), v("en_IN")], VOICE_PREFS.en)?.lang).toBe("en_IN");
    expect(pickVoice([v("en-US"), v("en-GB")], VOICE_PREFS.en)?.lang).toBe("en-GB");
    expect(pickVoice([v("fr-FR"), v("en-AU")], VOICE_PREFS.en)?.lang).toBe("en-AU");
    expect(pickVoice([v("fr-FR")], VOICE_PREFS.en)).toBeUndefined();
  });

  it("prefers a local voice among equals, and finds Urdu for later", () => {
    expect(pickVoice([v("en-IN"), v("en-IN", true)], VOICE_PREFS.en)?.localService).toBe(true);
    expect(pickVoice([v("en-IN"), v("ur_PK")], VOICE_PREFS.ur)?.lang).toBe("ur_PK");
  });

  it("clamps the speech rate to 0.7-1.3", () => {
    expect(clampRate(2)).toBe(1.3);
    expect(clampRate(0.1)).toBe(0.7);
    expect(clampRate(0.95)).toBe(0.95);
  });
});
