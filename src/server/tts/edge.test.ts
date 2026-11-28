import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/tts/route";
import { getStore } from "@/server/store/store";
import { getTtsProvider } from "./provider";

const h = vi.hoisted(() => ({ voices: [] as string[], failing: new Set<string>() }));
vi.mock("msedge-tts", () => ({
  OUTPUT_FORMAT: { AUDIO_24KHZ_48KBITRATE_MONO_MP3: "mp3" },
  MsEdgeTTS: class {
    voice = "";
    async setMetadata(voice: string) {
      this.voice = voice;
      h.voices.push(voice);
    }
    toStream() {
      const voice = this.voice;
      return {
        audioStream: (async function* () {
          if (h.failing.has(voice)) throw new Error("boom");
          yield Buffer.from([1, 2]);
          yield Buffer.from([3]);
        })(),
      };
    }
    close() {}
  },
}));

const call = (body: unknown) => POST(new Request("http://x/api/tts", { method: "POST", body: JSON.stringify(body) }));

beforeEach(async () => {
  h.voices = [];
  h.failing.clear();
  await getStore().clear();
});
afterEach(() => vi.unstubAllEnvs());

describe("provider per language", () => {
  it("English is edge by default, Urdu is none until Uplift is set", () => {
    expect(getTtsProvider("en")?.id).toBe("edge");
    expect(getTtsProvider("ur")).toBeNull();
    vi.stubEnv("TTS_PROVIDER", "uplift");
    vi.stubEnv("UPLIFT_API_KEY", "k");
    vi.stubEnv("UPLIFT_VOICE_ID", "v");
    expect(getTtsProvider("ur")?.id).toBe("uplift");
    expect(getTtsProvider("en")?.id).toBe("edge");
  });
  it("TTS_PROVIDER_EN and TTS_PROVIDER_UR override", () => {
    vi.stubEnv("TTS_PROVIDER_EN", "off");
    expect(getTtsProvider("en")).toBeNull();
    vi.stubEnv("TTS_PROVIDER_UR", "edge");
    expect(getTtsProvider("ur")?.id).toBe("edge");
  });
  it("EDGE_VOICE sets the voice (and the cache key)", () => {
    expect(getTtsProvider("en")?.voice).toBe("en-IN-NeerjaExpressiveNeural");
    vi.stubEnv("EDGE_VOICE", "en-US-AriaNeural");
    expect(getTtsProvider("en")?.voice).toBe("en-US-AriaNeural");
  });
});

describe("edge provider", () => {
  it("returns mp3 from the primary voice", async () => {
    const out = await getTtsProvider("en")!.synthesize("Hello", "en");
    expect([...out.audio]).toEqual([1, 2, 3]);
    expect(out.mime).toBe("audio/mpeg");
    expect(h.voices).toEqual(["en-IN-NeerjaExpressiveNeural"]);
  });
  it("falls back to the backup voice, then fails", async () => {
    h.failing.add("en-IN-NeerjaExpressiveNeural");
    await getTtsProvider("en")!.synthesize("Hello", "en");
    expect(h.voices).toEqual(["en-IN-NeerjaExpressiveNeural", "en-GB-RyanNeural"]);
    h.failing.add("en-GB-RyanNeural");
    await expect(getTtsProvider("en")!.synthesize("Hello", "en")).rejects.toThrow();
  });
});

describe("POST /api/tts with lang en", () => {
  it("serves English from edge and caches it", async () => {
    const a = await call({ text: "Your balance is 500 rupees", lang: "en" });
    const b = await call({ text: "Your balance is 500 rupees", lang: "en" });
    expect(a.status).toBe(200);
    expect(b.headers.get("Content-Type")).toBe("audio/mpeg");
    expect(h.voices).toHaveLength(1);
  });
  it("answers 501 when English is switched off, 503 when edge fails", async () => {
    h.failing.add("en-IN-NeerjaExpressiveNeural").add("en-GB-RyanNeural");
    expect((await call({ text: "Hi", lang: "en" })).status).toBe(503);
    vi.stubEnv("TTS_PROVIDER_EN", "off");
    expect((await call({ text: "Hi", lang: "en" })).status).toBe(501);
  });
  it("counts edge calls apart: TTS_DAILY_LIMIT does not limit English, EDGE_DAILY_LIMIT does", async () => {
    vi.stubEnv("TTS_DAILY_LIMIT", "1");
    vi.stubEnv("EDGE_DAILY_LIMIT", "2");
    expect((await call({ text: "one", lang: "en" })).status).toBe(200);
    expect((await call({ text: "two", lang: "en" })).status).toBe(200);
    expect((await call({ text: "three", lang: "en" })).status).toBe(429);
  });
});
