// Keyless AiProvider: regex/keyword intent parser, canned vision answers for the bundled demo images,
// rules-only scam check (scam-rules.ts). transcribe() throws so /api/stt answers 501.
import type { AiProvider, IntentContext, IntentResult, VisionResult } from "./provider";
import type { ScamVerdict } from "@/server/guard/scam-rules";

export class MockProvider implements AiProvider {
  readonly name = "mock" as const;

  async parseIntent(text: string, context?: IntentContext): Promise<IntentResult> {
    throw new Error("not implemented");
  }
  async transcribe(audio: Blob): Promise<{ text: string }> {
    throw new Error("not implemented");
  }
  async readImage(imageBase64: string, kind: "bill" | "note"): Promise<VisionResult> {
    throw new Error("not implemented");
  }
  async checkScam(text: string): Promise<ScamVerdict> {
    throw new Error("not implemented");
  }
  async isInjection(text: string): Promise<boolean> {
    throw new Error("not implemented");
  }
}
