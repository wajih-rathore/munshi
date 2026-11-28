// TTS seam. Urdu lines are spoken from the server so every device can hear them (browsers often have no Urdu voice).
// UpliftProvider when TTS_PROVIDER=uplift and its key and voice are set, otherwise none (the route answers 503 and the
// client falls back to the device voice).
import { UpliftProvider } from "./uplift";

export type TtsLang = "ur" | "en";

export interface TtsProvider {
  readonly id: string;
  /** Identifies the voice, so changing it makes a new cache key. */
  readonly voice: string;
  synthesize(text: string, lang: TtsLang): Promise<{ audio: Uint8Array; mime: string }>;
}

export function getTtsProvider(): TtsProvider | null {
  if (process.env.TTS_PROVIDER !== "uplift") return null;
  const key = process.env.UPLIFT_API_KEY;
  const voice = process.env.UPLIFT_VOICE_ID;
  return key && voice ? new UpliftProvider(key, voice) : null;
}
