import { describe, expect, it } from "vitest";
import { NO_SENSORS, channelVerdict, isAtEar, withReading } from "./verdict";

describe("channelVerdict", () => {
  it("names the quieter channel as the earpiece when the gap is at least 8 dB", () => {
    expect(channelVerdict(-40, -20, -70)).toEqual({ text: "Stereo: earpiece is LEFT", ear: "left" });
    expect(channelVerdict(-20, -28, -70)).toEqual({ text: "Stereo: earpiece is RIGHT", ear: "right" });
  });
  it("calls it mono when both channels are within 8 dB", () => {
    expect(channelVerdict(-20, -27.9, -70).ear).toBeNull();
    expect(channelVerdict(-20, -27.9, -70).text).toMatch(/^Mono/);
  });
  it("is inconclusive when the tone is not above silence", () => {
    expect(channelVerdict(-66, -80, -70).text).toMatch(/^Inconclusive/);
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
  it("keeps peaks and counts entries into AT EAR", () => {
    let s = withReading(upright, { touches: 1, radiusX: 30, force: 0.4 });
    s = withReading(s, { touches: 0, radiusX: 0, force: 0 });
    s = withReading(s, { touches: 3 });
    expect(s).toMatchObject({ peakTouches: 3, peakRadius: 30, peakForce: 0.4, atEarCount: 2 });
  });
});
