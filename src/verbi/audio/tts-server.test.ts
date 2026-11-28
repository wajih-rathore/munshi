import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cancelSpeech, speak, speechIdle } from "./tts";

const UR = "آپ کا بیلنس پانچ ہزار روپے ہے";
const UR2 = "شکریہ";

class FakeAudio {
  static all: FakeAudio[] = [];
  playbackRate = 1;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeupdate: (() => void) | null = null;
  onloadedmetadata: (() => void) | null = null;
  onpause: (() => void) | null = null;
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
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:${Math.random()}`);
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});

afterEach(() => {
  cancelSpeech();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ok = () => new Response(new Uint8Array([1]));
// Urdu goes through `urdu`, English lines get 503 and fall back to the device voice.
const byLang = (urdu: () => Promise<Response>) => async (_url: string, init: RequestInit) =>
  JSON.parse(init.body as string).lang === "ur" ? urdu() : new Response("", { status: 503 });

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
    vi.stubGlobal("fetch", vi.fn(byLang(async () => ok())));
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

  it("is not idle while a line is fetching or playing, and idle again after cancel", async () => {
    let release: (r: Response) => void = () => {};
    const fetchMock = vi.fn(() => new Promise<Response>((res) => (release = res)));
    vi.stubGlobal("fetch", fetchMock);
    expect(speechIdle()).toBe(true);
    const p = speak("ایک ہزار");
    expect(speechIdle()).toBe(false); // the fetch gap
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    release(ok());
    await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(1));
    expect(speechIdle()).toBe(false); // playing
    FakeAudio.all[0].onended?.();
    await p;
    expect(speechIdle()).toBe(true);
    void speak("دو ہزار");
    expect(speechIdle()).toBe(false);
    cancelSpeech();
    expect(speechIdle()).toBe(true);
  });

  it("an interrupting line does not wait for a stuck fetch", async () => {
    vi.stubGlobal("fetch", vi.fn(byLang(() => new Promise<Response>(() => {}))));
    void speak(UR);
    await speak("hello", { interrupt: true });
    expect(spoken).toEqual(["hello"]);
  });

  it("a lost onended does not block the queue", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(async () => ok()));
    const p = speak(UR);
    await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(1));
    Object.assign(FakeAudio.all[0], { duration: 3 });
    FakeAudio.all[0].onloadedmetadata?.();
    await vi.advanceTimersByTimeAsync(5000 / 0.95 + 100);
    await p;
    vi.useRealTimers();
    expect(speechIdle()).toBe(true);
  });

  it("remembers 501 for the session but not 503, and caps the url cache at 50", async () => {
    vi.resetModules();
    const tts = await import("./tts");
    const fetchMock = vi.fn(async () => new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await tts.speak(UR);
    await tts.speak(UR);
    expect(fetchMock).toHaveBeenCalledTimes(2); // 503 is retried
    fetchMock.mockImplementation(async () => new Response("", { status: 501 }));
    await tts.speak(UR);
    await tts.speak(UR);
    expect(fetchMock).toHaveBeenCalledTimes(3); // one 501, then skipped
    expect(spoken).toHaveLength(4);

    vi.stubGlobal("fetch", vi.fn(async () => ok()));
    vi.resetModules();
    const fresh = await import("./tts");
    const revoke = vi.mocked(URL.revokeObjectURL);
    for (let i = 0; i < 51; i++) {
      const p = fresh.speak(`لائن ${i}`);
      await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(i + 1));
      FakeAudio.all[i].onended?.();
      await p;
    }
    expect(revoke).toHaveBeenCalledTimes(1);
  });

  it("speaks English from the server too, and remembers 501 per language", async () => {
    vi.resetModules();
    const tts = await import("./tts");
    const fetchMock = vi.fn(async () => new Response("", { status: 501 }));
    vi.stubGlobal("fetch", fetchMock);
    await tts.speak("Hello");
    await tts.speak("Hello");
    expect(fetchMock).toHaveBeenCalledTimes(1); // English 501 remembered
    expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).lang).toBe("en");
    await tts.speak(UR); // Urdu is still tried
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(spoken).toEqual(["Hello", "Hello", UR]);
    fetchMock.mockImplementation(async () => ok());
    const p = tts.speak("Thanks"); // other English text is skipped too
    await p;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("plays server audio for English", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok()));
    const p = speak("Your balance is five thousand rupees");
    await vi.waitFor(() => expect(FakeAudio.all).toHaveLength(1));
    FakeAudio.all[0].onended?.();
    await p;
    expect(spoken).toEqual([]);
  });
});
