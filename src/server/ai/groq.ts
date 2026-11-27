// Groq (OpenAI-compatible REST) AiProvider. Models are env-overridable; the key never reaches the client.
import type { AiProvider, IntentContext, IntentResult, VisionResult } from "./provider";
import type { ScamVerdict } from "@/server/guard/scam-rules";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export const GROQ_MODELS = {
  stt: process.env.GROQ_STT_MODEL ?? "whisper-large-v3-turbo",
  intent: process.env.GROQ_INTENT_MODEL ?? "openai/gpt-oss-20b",
  vision: process.env.GROQ_VISION_MODEL ?? "qwen/qwen3.8-27b",
  guard: process.env.GROQ_GUARD_MODEL ?? "meta-llama/llama-prompt-guard-2-86m",
};

export class GroqProvider implements AiProvider {
  readonly name = "groq" as const;

  constructor(private readonly apiKey: string) {}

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
