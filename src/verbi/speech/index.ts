// One push-to-talk interface for both recognisers, so the dialogue can swap them.
import type { Lang } from "@/lib/i18n/lang";
import { createRecorder } from "./recorder";
import { createWebSpeech } from "./webspeech";

/** unsupported = no way to listen on this device; unavailable = the speech service failed this time. */
export type SpeechError = "no_mic" | "denied" | "network" | "unsupported" | "unavailable";

/** Exactly one of onFinal / onNoSpeech / onError is called per start(), unless abort() is called first. */
export type RecogniserHandlers = {
  onFinal(text: string): void;
  onNoSpeech(): void;
  onError(error: SpeechError): void;
  onInterim?(text: string): void;
  /** Mic opened by Munshi (no finger to release): end by itself after an answer, or give up (no speech) after a hard cap. */
  endOnPause?: boolean;
};

export interface Recogniser {
  start(handlers: RecogniserHandlers): void; // finger down
  stop(): void; // finger up: finish and deliver the result
  abort(): void; // drop everything, no callback
}

/** Web Speech when the browser has it, otherwise record and send to /api/stt. Null when neither is possible. */
export function pickRecogniser(stt: (audio: Blob, lang: Lang) => Promise<string>, lang?: string): Recogniser | null {
  return createWebSpeech(lang) ?? createRecorder(stt);
}

export { createRecorder, createWebSpeech };
