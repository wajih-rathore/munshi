// POST /api/stt: audio -> {text} via Groq Whisper. Only used when Web Speech is unavailable; stores and logs nothing.
// Body: the raw audio blob (Content-Type audio/*), or multipart form-data with an "audio" or "file" field.
// ?lang=ur when the app is in Urdu.
// The mock provider has no STT, so this answers 501 without a GROQ_API_KEY.
import { en } from "@/lib/i18n/en-server";
import { getAi } from "@/server/ai/provider";
import { fail } from "@/server/http";

const MAX_BYTES = 4_500_000; // Vercel's request body limit

async function readAudio(req: Request): Promise<Blob | null> {
  if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("audio") ?? form?.get("file");
    return file instanceof Blob ? file : null;
  }
  return req.blob();
}

export async function POST(req: Request) {
  const ai = getAi();
  if (ai.name === "mock") return fail(501, en.stt.unavailable);
  const audio = await readAudio(req);
  if (!audio?.size || audio.size > MAX_BYTES) return fail(400, en.stt.noAudio);
  const lang = new URL(req.url).searchParams.get("lang") === "ur" ? "ur" : "en";
  try {
    return Response.json(await ai.transcribe(audio, lang));
  } catch (e) {
    console.error("stt failed:", (e as Error).message);
    return fail(502, en.error.service);
  }
}
