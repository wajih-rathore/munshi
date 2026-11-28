// Web Speech API recogniser (Chrome/Android: webkitSpeechRecognition). Audio goes to the browser's own service,
// never to our server. TS's DOM lib has no SpeechRecognition constructor type, so the small shape we use is declared here.
import { currentLang } from "@/lib/i18n/lang";
import type { Recogniser, SpeechError } from "./index";

type ResultList = ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;

type NativeRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type RecognitionCtor = new () => NativeRecognition;

function nativeCtor(): RecognitionCtor | undefined {
  const g = globalThis as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return g.SpeechRecognition ?? g.webkitSpeechRecognition;
}

const AUTO_CAP_MS = 8000;

export const isWebSpeechSupported = () => nativeCtor() !== undefined;

// Spec error codes -> ours. "aborted" is our own abort() and stays silent.
const ERRORS: Record<string, SpeechError | "no_speech"> = {
  "no-speech": "no_speech",
  "audio-capture": "no_mic",
  "not-allowed": "denied",
  "service-not-allowed": "denied",
  network: "network",
  "language-not-supported": "unsupported",
};

/**
 * Null when the browser has no Web Speech recogniser. Without `lang`: ur-PK when the app is in Urdu, else en-IN
 * (closest to Pakistani English), read at each press so a language switch applies at once.
 */
export function createWebSpeech(lang?: string): Recogniser | null {
  const Ctor = nativeCtor();
  if (!Ctor) return null;
  let current: { rec: NativeRecognition; settled: boolean; clearCap: () => void } | null = null;
  const drop = () => {
    if (!current) return;
    current.settled = true; // no callback for a dropped session
    current.clearCap();
    current.rec.abort();
    current = null;
  };

  return {
    start(h) {
      drop();
      const rec = new Ctor();
      const session = { rec, settled: false, clearCap: () => clearTimeout(cap) };
      current = session;
      const settle = (fn: () => void) => {
        if (session.settled) return;
        session.settled = true;
        fn();
      };
      let heard = "";
      rec.lang = lang ?? (currentLang() === "ur" ? "ur-PK" : "en-IN");
      rec.continuous = !h.endOnPause; // keep listening while the finger is down; an auto-opened mic stops at the first pause
      let cap: ReturnType<typeof setTimeout> | undefined;
      if (h.endOnPause) cap = setTimeout(() => rec.stop(), AUTO_CAP_MS); // nothing heard: onend then reports no_speech
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        // Rebuild from the whole list: finals plus the latest interim, so a late final is never lost on stop().
        heard = Array.from(e.results, (r) => r[0].transcript).join(" ").replace(/\s+/g, " ").trim();
        h.onInterim?.(heard);
      };
      rec.onerror = (e) => {
        clearTimeout(cap);
        if (e.error === "aborted") return;
        const kind = ERRORS[e.error] ?? "unavailable";
        settle(() => (kind === "no_speech" ? h.onNoSpeech() : h.onError(kind)));
      };
      rec.onend = () => settle(() => {
          clearTimeout(cap);
          if (heard) h.onFinal(heard);
          else h.onNoSpeech();
        });
      try {
        rec.start();
      } catch {
        settle(() => h.onError("unavailable"));
      }
    },
    stop() {
      current?.rec.stop();
    },
    abort: drop,
  };
}
