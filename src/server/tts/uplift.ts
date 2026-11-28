// Uplift AI Orator REST: https://docs.upliftai.org/api-reference/endpoint/text-to-speech
// POST /v1/synthesis/text-to-speech, "Authorization: Bearer <key>", JSON {voiceId, text, outputFormat}; audio bytes come back directly.
import type { TtsProvider } from "./provider";

export class UpliftProvider implements TtsProvider {
  readonly id = "uplift";
  constructor(
    private readonly key: string,
    readonly voice: string,
  ) {}

  async synthesize(text: string) {
    const res = await fetch("https://api.upliftai.org/v1/synthesis/text-to-speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ voiceId: this.voice, text, outputFormat: "MP3_22050_32" }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`uplift tts ${res.status}`);
    return { audio: new Uint8Array(await res.arrayBuffer()), mime: "audio/mpeg" };
  }
}
