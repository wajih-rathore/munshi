// Microsoft Edge read-aloud neural voices via msedge-tts (unofficial, free, no key). Tries the primary voice, then the
// backup, each with a 5 s limit; if both fail the route answers 503 and the client speaks with the device voice.
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import type { TtsProvider } from "./provider";

async function synthOnce(voice: string, text: string): Promise<Uint8Array> {
  const tts = new MsEdgeTTS();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      (async () => {
        await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
        const chunks: Buffer[] = [];
        for await (const c of tts.toStream(text).audioStream) chunks.push(c as Buffer);
        if (!chunks.length) throw new Error("edge tts returned no audio");
        return new Uint8Array(Buffer.concat(chunks));
      })(),
      new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error("edge tts timeout")), 5000))),
    ]);
  } finally {
    clearTimeout(timer);
    tts.close();
  }
}

export class EdgeProvider implements TtsProvider {
  readonly id = "edge";
  constructor(
    readonly voice: string,
    private readonly backup: string,
  ) {}

  async synthesize(text: string) {
    try {
      return { audio: await synthOnce(this.voice, text), mime: "audio/mpeg" };
    } catch {
      return { audio: await synthOnce(this.backup, text), mime: "audio/mpeg" };
    }
  }
}
