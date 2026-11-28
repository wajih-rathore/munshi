// TTS seam. Lines are spoken from the server so every device sounds the same (browsers often have no Urdu voice, and
// the device English voice is robotic). Urdu: UpliftProvider (TTS_PROVIDER_UR, default TTS_PROVIDER). English: Edge
// neural voices (TTS_PROVIDER_EN, default "edge"). No provider -> the route answers 501 and the client uses the device voice.
import { EdgeProvider } from "./edge";
import { UpliftProvider } from "./uplift";

export type TtsLang = "ur" | "en";

export interface TtsProvider {
  readonly id: string;
  /** Identifies the voice, so changing it makes a new cache key. */
  readonly voice: string;
  synthesize(text: string, lang: TtsLang): Promise<{ audio: Uint8Array; mime: string }>;
}

export function getTtsProvider(lang: TtsLang = "ur"): TtsProvider | null {
  const name = lang === "en" ? process.env.TTS_PROVIDER_EN || "edge" : process.env.TTS_PROVIDER_UR || process.env.TTS_PROVIDER;
  if (name === "edge") {
    return new EdgeProvider(process.env.EDGE_VOICE || "en-IN-NeerjaExpressiveNeural", process.env.EDGE_VOICE_BACKUP || "en-GB-RyanNeural");
  }
  if (name !== "uplift") return null;
  const key = process.env.UPLIFT_API_KEY;
  const voice = process.env.UPLIFT_VOICE_ID;
  return key && voice ? new UpliftProvider(key, voice) : null;
}
