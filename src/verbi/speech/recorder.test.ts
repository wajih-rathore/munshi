import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecorder } from "./recorder";

vi.mock("@/lib/i18n/lang", () => ({ currentLang: vi.fn(() => "en") }));

class FakeMediaRecorder {
  state = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["x"]) });
    void this.onstop?.();
  }
}

const close = vi.fn(() => Promise.resolve());
class FakeAudioContext {
  resume = vi.fn(() => Promise.resolve());
  close = close;
  createAnalyser() {
    return { fftSize: 4, getFloatTimeDomainData: () => {} };
  }
  createMediaStreamSource() {
    return { connect: () => {} };
  }
}

const setup = () => {
  vi.useFakeTimers();
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  vi.stubGlobal("AudioContext", FakeAudioContext);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) } });
  const stt = vi.fn(() => Promise.resolve("hello"));
  const h = { onFinal: vi.fn(), onNoSpeech: vi.fn(), onError: vi.fn(), endOnPause: true };
  return { stt, h, rec: createRecorder(stt)! };
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  close.mockClear();
});

describe("recorder auto-stop", () => {
  it("abort discards: no upload, no callbacks, timers and AudioContext released", async () => {
    const { stt, h, rec } = setup();
    rec.start(h);
    await vi.advanceTimersByTimeAsync(0);
    rec.abort();
    await vi.advanceTimersByTimeAsync(10000);
    expect(stt).not.toHaveBeenCalled();
    expect(h.onFinal).not.toHaveBeenCalled();
    expect(h.onNoSpeech).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a manual stop() also releases the cap timer and AudioContext", async () => {
    const { h, rec } = setup();
    rec.start(h);
    await vi.advanceTimersByTimeAsync(0);
    rec.stop();
    expect(close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a throwing AudioContext constructor still leaves the cap in place", async () => {
    const { stt, h, rec } = setup();
    vi.stubGlobal("AudioContext", function () {
      throw new Error("no audio");
    });
    rec.start(h);
    await vi.advanceTimersByTimeAsync(8000);
    expect(stt).toHaveBeenCalledOnce();
  });
});
