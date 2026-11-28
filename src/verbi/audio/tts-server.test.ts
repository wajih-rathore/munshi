import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cancelSpeech, speak } from "./tts";

const UR = "آپ کا بیلنس پانچ ہزار روپے ہے";
const UR2 = "شکریہ";

class FakeAudio {
  static all: FakeAudio[] = [];
  playbackRate = 1;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeupdate: (() => void) | null = null;
  paused = false;
  constructor(public src: string) {
    FakeAudio.all.push(this);
  }
  play = () => Promise.resolve();
  pause = () => void (this.paused = true);
}

let spoken: string[];
let cancels: number;

beforeEach(() => {
  FakeAudio.all = [];
  spoken = [];
  cancels = 0;
  const synthesis = {
    getVoices: () => [],
    cancel: () => void cancels++,
    speak: (u: { text: string; onend: () => void }) => {
      spoken.push(u.text);
      queueMicrotask(() => u.onend());
    },
  };
  vi.stubGlobal("window", { speechSynthesis: synthesis });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("URL", { createObjectURL: () => `blob:${Math.random()}` });
});

afterEach(() => {
  cancelSpeech();
  vi.unstubAllGlobals();
});

const ok = () => new Response(new Uint8Array([1]));

describe("speak with server Urdu audio", () => {
  it("falls back to the device voice when the server fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    await speak("نہیں");
    expect(spoken).toEqual(["نہیں"]);
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    await speak(UR);
    expect(spoken).toEqual(["نہیں", UR]);
  });

  it("plays server audio instead of the device voice, and caches the url per text", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const p = speak("ایک");
    await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(1));
    FakeAudio.all[0].onended?.();
    await p;
    const q = speak("ایک");
    await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(2));
    FakeAudio.all[1].onended?.();
    await q;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(spoken).toEqual([]);
  });

  it("interrupt cancels the playing and queued lines", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok()));
    const first = speak(UR);
    const queued = speak(UR2);
    await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(1));
    const next = speak("hello", { interrupt: true });
    await Promise.all([first, queued, next]);
    expect(FakeAudio.all[0].paused).toBe(true);
    expect(FakeAudio.all).toHaveLength(1); // the queued Urdu line never started
    expect(spoken).toEqual(["hello"]);
    expect(cancels).toBeGreaterThan(0);
  });
});
