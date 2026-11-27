// POST /api/stt: audio blob -> {text} via Groq Whisper. Only used when Web Speech is unavailable; stores nothing.
// The mock provider has no STT, so this answers 501 without a GROQ_API_KEY.
import { notImplemented } from "@/server/http";

export async function POST() {
  return notImplemented();
}
