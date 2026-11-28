// POST /api/tts: {text, lang} -> audio bytes. POST so spoken text (balances, names) never lands in a URL or CDN log.
// 501 when no provider is configured (the client then skips this route for the session), 503 when it fails, 429 over
// TTS_DAILY_LIMIT Uplift calls a day (Edge has its own EDGE_DAILY_LIMIT) (cache hits are free); the client speaks with the device voice. Audio is cached per line.
import { createHash } from "node:crypto";
import { z } from "zod";
import { fail, readJson } from "@/server/http";
import { getStore } from "@/server/store/store";
import { getTtsProvider } from "@/server/tts/provider";

const Body = z.object({ text: z.string().trim().min(1).max(300), lang: z.enum(["ur", "en"]) });

type Cached = { audio: string; mime: string }; // base64; a sentence of mp3 is ~20-60 KB

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const provider = getTtsProvider(body.lang);
  if (!provider) return fail(501, "no speech provider");

  const hash = createHash("sha256").update([provider.id, provider.voice, body.lang, body.text].join("\n")).digest("hex");
  const key = `tts:${hash}`;
  const store = getStore();
  let hit = await store.get<Cached>(key);
  if (!hit) {
    // Uplift is paid (TTS_DAILY_LIMIT); Edge is free, so it only has an abuse cap (EDGE_DAILY_LIMIT), counted apart.
    const edge = provider.id === "edge";
    const day = `tts:calls:${edge ? "edge:" : ""}${new Date().toISOString().slice(0, 10)}`; // not atomic: a soft cap
    const calls = (await store.get<number>(day)) ?? 0;
    const limit = edge ? Number(process.env.EDGE_DAILY_LIMIT || 2000) : Number(process.env.TTS_DAILY_LIMIT || 300);
    if (calls >= limit) return fail(429, "daily speech limit reached");
    await store.set(day, calls + 1, { ttlSeconds: 2 * 86400 });
    try {
      const { audio, mime } = await provider.synthesize(body.text, body.lang);
      hit = { audio: Buffer.from(audio).toString("base64"), mime };
    } catch (e) {
      console.error("tts provider failed:", e instanceof Error ? e.message : "unknown"); // never the key or the text
      return fail(503, "speech provider failed");
    }
    await store.set(key, hit, { ttlSeconds: 30 * 86400 }); // lines hold balances and names
  }
  return new Response(Buffer.from(hit.audio, "base64"), { headers: { "Content-Type": hit.mime } });
}
