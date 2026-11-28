import { afterEach, describe, expect, it, vi } from "vitest";
import { currentLang } from "@/lib/i18n/lang";
import { createWebSpeech, isWebSpeechSupported } from "./webspeech";

vi.mock("@/lib/i18n/lang", () => ({ currentLang: vi.fn(() => "en") })); // the language without FLAGS.urdu

class FakeRecognition {
  static last: FakeRecognition;
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: ((e: { results: unknown }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn(() => {
    this.onerror?.({ error: "aborted" });
    this.onend?.();
  });
  constructor() {
    FakeRecognition.last = this;
  }
  say(...parts: [string, boolean][]) {
    this.onresult?.({ results: parts.map(([transcript, isFinal]) => ({ isFinal, 0: { transcript } })) });
  }
}

const handlers = () => ({ onFinal: vi.fn(), onNoSpeech: vi.fn(), onError: vi.fn(), onInterim: vi.fn() });

describe("webspeech", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reports not supported", () => {
    expect(isWebSpeechSupported()).toBe(false);
    expect(createWebSpeech()).toBeNull();
  });

  it("push-to-talk: interim results, then the final text on release (en-IN)", () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const h = handlers();
    const rec = createWebSpeech()!;
    rec.start(h);
    const native = FakeRecognition.last;
    expect(native).toMatchObject({ lang: "en-IN", continuous: true, interimResults: true });
    native.say(["send five", false]);
    native.say(["send five thousand", true], [" to Ali", false]);
    expect(h.onInterim).toHaveBeenLastCalledWith("send five thousand to Ali");
    rec.stop();
    expect(h.onFinal).toHaveBeenCalledExactlyOnceWith("send five thousand to Ali");
  });

  it("auto-opened: not continuous, ends itself on the first final, and gives up at the cap", () => {
    vi.useFakeTimers();
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    const h = { ...handlers(), endOnPause: true };
    createWebSpeech()!.start(h);
    expect(FakeRecognition.last.continuous).toBe(false);
    FakeRecognition.last.say(["five thousand", true]);
    FakeRecognition.last.onend?.(); // the browser ends a non-continuous session after the final
    expect(h.onFinal).toHaveBeenCalledExactlyOnceWith("five thousand");
    const quiet = { ...handlers(), endOnPause: true };
    createWebSpeech()!.start(quiet);
    vi.advanceTimersByTime(8000);
    expect(FakeRecognition.last.stop).toHaveBeenCalled();
    expect(quiet.onNoSpeech).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it("listens in ur-PK when the app is in Urdu, checked at each press", () => {
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    const rec = createWebSpeech()!;
    vi.mocked(currentLang).mockReturnValueOnce("ur");
    rec.start(handlers());
    expect(FakeRecognition.last.lang).toBe("ur-PK");
    rec.start(handlers());
    expect(FakeRecognition.last.lang).toBe("en-IN");
    createWebSpeech("en-US")!.start(handlers()); // an explicit language wins
    expect(FakeRecognition.last.lang).toBe("en-US");
  });

  it("no speech is reported once", () => {
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    const h = handlers();
    createWebSpeech()!.start(h);
    FakeRecognition.last.onerror?.({ error: "no-speech" });
    FakeRecognition.last.onend?.();
    expect(h.onNoSpeech).toHaveBeenCalledOnce();
    expect(h.onFinal).not.toHaveBeenCalled();
  });

  it("maps permission errors, and abort stays silent", () => {
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    const h = handlers();
    const rec = createWebSpeech()!;
    rec.start(h);
    FakeRecognition.last.onerror?.({ error: "not-allowed" });
    expect(h.onError).toHaveBeenCalledWith("denied");

    const h2 = handlers();
    rec.start(h2);
    FakeRecognition.last.say(["hello", true]);
    rec.abort();
    expect(h2.onFinal).not.toHaveBeenCalled();
    expect(h2.onNoSpeech).not.toHaveBeenCalled();
    expect(h2.onError).not.toHaveBeenCalled();
  });
});
