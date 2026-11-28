import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/tts/route";
import { getStore } from "@/server/store/store";
import { getTtsProvider } from "./provider";

const call = (body: unknown) => POST(new Request("http://x/api/tts", { method: "POST", body: JSON.stringify(body) }));
const UR = "آپ کا بیلنس پانچ ہزار روپے ہے";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getTtsProvider", () => {
  it("is none by default and when key or voice is missing", () => {
    expect(getTtsProvider()).toBeNull();
    vi.stubEnv("TTS_PROVIDER", "uplift");
    expect(getTtsProvider()).toBeNull();
    vi.stubEnv("UPLIFT_API_KEY", "k");
    expect(getTtsProvider()).toBeNull();
  });
  it("is uplift when configured", () => {
    vi.stubEnv("TTS_PROVIDER", "uplift");
    vi.stubEnv("UPLIFT_API_KEY", "k");
    vi.stubEnv("UPLIFT_VOICE_ID", "v");
    expect(getTtsProvider()?.id).toBe("uplift");
  });
});

describe("POST /api/tts", () => {
  beforeEach(async () => {
    await getStore().clear();
    vi.stubEnv("TTS_PROVIDER", "uplift");
    vi.stubEnv("UPLIFT_API_KEY", "k");
    vi.stubEnv("UPLIFT_VOICE_ID", "v");
  });

  it("rejects bad input with 400", async () => {
    expect((await call({ text: "x".repeat(301), lang: "ur" })).status).toBe(400);
    expect((await call({ text: "", lang: "ur" })).status).toBe(400);
    expect((await call({ text: "hello", lang: "en" })).status).toBe(400);
  });

  it("answers 501 with no provider", async () => {
    vi.stubEnv("TTS_PROVIDER", "");
    expect((await call({ text: UR, lang: "ur" })).status).toBe(501);
  });

  it("answers 429 over the daily limit, counting provider calls only", async () => {
    vi.stubEnv("TTS_DAILY_LIMIT", "2");
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1])));
    vi.stubGlobal("fetch", fetchMock);
    expect((await call({ text: "ایک", lang: "ur" })).status).toBe(200);
    expect((await call({ text: "ایک", lang: "ur" })).status).toBe(200); // cache hit, free
    expect((await call({ text: "دو", lang: "ur" })).status).toBe(200);
    expect((await call({ text: "تین", lang: "ur" })).status).toBe(429);
    expect((await call({ text: "ایک", lang: "ur" })).status).toBe(200); // cached lines still play
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("calls Uplift once and serves repeats from the cache", async () => {
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetchMock);
    const a = await call({ text: UR, lang: "ur" });
    const b = await call({ text: UR, lang: "ur" });
    expect(a.headers.get("Content-Type")).toBe("audio/mpeg");
    expect([...new Uint8Array(await b.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.upliftai.org/v1/synthesis/text-to-speech");
    expect(JSON.parse(init.body as string)).toMatchObject({ voiceId: "v", text: UR });
  });

  it("answers 503 when the provider fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    expect((await call({ text: UR, lang: "ur" })).status).toBe(503);
  });
});
