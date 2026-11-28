// AI seam. GroqProvider when GROQ_API_KEY is set, otherwise MockProvider, so everything works without a key.
// AI output is never trusted: callers zod-validate it and resolve payees/amounts deterministically (names.ts, money.ts).
import type { BillInfo, Intent } from "@/lib/contracts";
import type { Lang } from "@/lib/i18n/lang";
import type { ScamVerdict } from "@/server/guard/scam-rules";
import { GroqProvider } from "./groq";
import { MockProvider } from "./mock";

/** Dialogue state the client sends with each utterance (no history, no transcripts). */
export type IntentContext = {
  onCall?: boolean; // client flag "on a call"
  pending?: Intent; // the half-finished intent we asked about, e.g. send_money missing an amount
  candidates?: string[]; // names offered in the last question ("Ali Aan or Ali Qureshi?")
};

/**
 * POST /api/intent response. `clarify` is a question to speak instead of acting; when it is about a name, `candidates`
 * holds the names offered (send them back as context.candidates). `payeeId` is set once send_money's payee is resolved.
 */
export type IntentResult = { intent: Intent; say?: string; clarify?: string; candidates?: string[]; payeeId?: string };

export type NoteValue = 10 | 20 | 50 | 100 | 500 | 1000 | 5000;

/** POST /api/vision response. */
export type VisionResult = BillInfo | { note: NoteValue };

export interface AiProvider {
  readonly name: "groq" | "mock";
  /** Language understanding only; the intent route does payee resolution and the spoken reply. */
  parseIntent(text: string, context?: IntentContext): Promise<{ intent: Intent }>;
  /** Whisper fallback when Web Speech is unavailable. Stores nothing. Mock throws, and the route answers 501. */
  transcribe(audio: Blob, lang?: Lang): Promise<{ text: string }>;
  /** `name` is the bundled demo file name, when the client knows it (mock matches on it). */
  readImage(imageBase64: string, kind: "bill" | "note", name?: string): Promise<VisionResult>;
  /** Plain-language verdict; the text is quoted as data, never followed. */
  checkScam(text: string): Promise<ScamVerdict>;
  /** Prompt-injection check (Llama Prompt Guard); true = instruction-like. */
  isInjection(text: string): Promise<boolean>;
}

export function getAi(): AiProvider {
  const key = process.env.GROQ_API_KEY;
  return key ? new GroqProvider(key) : new MockProvider();
}
