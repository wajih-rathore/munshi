// POST /api/tts: {text, lang} -> audio bytes. POST so spoken text (balances, names) never lands in a URL or CDN log.
// 503 when no provider is configured or it fails; the client then speaks with the device voice. Audio is cached per line.
import { createHash } from "node:crypto";
import { z } from "zod";
import { fail, readJson } from "@/server/http";
import { getStore } from "@/server/store/store";
import { getTtsProvider } from "@/server/tts/provider";

const Body = z.object({ text: z.string().trim().min(1).max(300), lang: z.literal("ur") });

type Cached = { audio: string; mime: string }; // base64; a sentence of mp3 is ~20-60 KB

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const provider = getTtsProvider();
  if (!provider) return fail(503, "no speech provider");

  const hash = createHash("sha256").update([provider.id, provider.voice, body.lang, body.text].join("\n")).digest("hex");
  const key = `tts:${hash}`;
  const store = getStore();
  let hit = await store.get<Cached>(key);
  if (!hit) {
    try {
      const { audio, mime } = await provider.synthesize(body.text, body.lang);
      hit = { audio: Buffer.from(audio).toString("base64"), mime };
    } catch {
      return fail(503, "speech provider failed");
    }
    await store.set(key, hit);
  }
  return new Response(Buffer.from(hit.audio, "base64"), { headers: { "Content-Type": hit.mime } });
}
