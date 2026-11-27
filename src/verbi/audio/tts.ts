// Text-to-speech on the device's speechSynthesis (docs/DESIGN.md §6.4). Browser-only at call time.

type VoiceLike = Pick<SpeechSynthesisVoice, "lang" | "localService">;

/** Voice preference per language (Android ships ur_PK). */
export const VOICE_PREFS = {
  en: ["en-in", "en-gb", "en-us", "en"],
  ur: ["ur-pk", "ur-in", "ur"],
} as const;

export type SpeechLanguage = keyof typeof VOICE_PREFS;

/** Pick the best voice: first preference that matches (exact lang, then language prefix); local voices win ties. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], prefs: readonly string[]): V | undefined {
  const norm = (lang: string) => lang.replace("_", "-").toLowerCase(); // Android reports en_IN
  for (const pref of prefs) {
    const matches = voices.filter((v) => {
      const lang = norm(v.lang);
      return pref.includes("-") ? lang === pref : lang === pref || lang.startsWith(`${pref}-`);
    });
    if (matches.length) return matches.find((v) => v.localService) ?? matches[0];
  }
  return undefined;
}

export const clampRate = (rate: number) => Math.min(1.3, Math.max(0.7, rate));

/** The voice follows the script: Urdu text gets an Urdu voice, and English fallback lines keep an English one. */
export const speechLanguage = (text: string): SpeechLanguage => (/[؀-ۿ]/.test(text) ? "ur" : "en");

let rate = 0.95;

export function setRate(next: number) {
  rate = clampRate(next);
}

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

/**
 * Speak `text`. Utterances queue in order; `interrupt` cancels whatever is speaking or queued first.
 * Resolves when this utterance ends (or immediately when speech is unavailable). Never rejects.
 */
export function speak(text: string, opts: { interrupt?: boolean } = {}): Promise<void> {
  const s = synth();
  if (!s || !text) return Promise.resolve();
  if (opts.interrupt) s.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const language = speechLanguage(text);
    const voice = pickVoice(s.getVoices(), VOICE_PREFS[language]);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? (language === "en" ? "en-IN" : "ur-PK");
    u.rate = rate;
    u.onboundary = () => void (lastWord = performance.now());
    u.onend = u.onerror = () => resolve();
    s.speak(u);
  });
}

let lastWord = -Infinity;
/** performance.now() of the last word boundary spoken (drives the Line while speaking; some voices send none). */
export const lastWordAt = () => lastWord;

export function cancelSpeech() {
  synth()?.cancel();
}

// Self-voicing: Verbi speaks its own screens and controls (touch to hear). Off for screen-reader users (onboarding asks,
// Settings changes it): TalkBack reads the controls, and the session sends Munshi's answers to live regions.
const KEY = "verbi.selfVoicing";
const listeners = new Set<() => void>();

export function getSelfVoicing(): boolean {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(KEY) !== "off";
}

export function setSelfVoicing(on: boolean) {
  if (!on) cancelSpeech(); // the screen reader speaks from here on
  localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((l) => l());
}

/** For useSyncExternalStore. */
export function subscribeSelfVoicing(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
