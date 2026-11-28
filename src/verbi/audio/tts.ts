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
  if (current) current.audio.playbackRate = rate;
}

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

let lastWord = -Infinity;
/** performance.now() of the last word boundary or audio tick spoken (drives the Line while speaking; some voices send none). */
export const lastWordAt = () => lastWord;

// Lines come from the server (POST /api/tts): many devices have no Urdu voice and the device English voice is robotic. Any failure falls back to the
// device voice. One queue serves both paths so lines keep their order; `generation` invalidates everything queued by cancel.
let generation = 0;
let tail: Promise<void> = Promise.resolve();
let current: { audio: HTMLAudioElement; stop: () => void } | null = null;
const urlCache = new Map<string, string>(); // text -> object URL, so repeats in a session do not refetch
const URL_CACHE_MAX = 50;
let queued = 0; // lines queued or playing in this generation
const noServer = new Set<SpeechLanguage>(); // languages the server answered 501 for (no provider): skip /api/tts for them this session

/** True when no line is queued, fetching or playing. The session waits on this (and the synth) before "spoken". */
export const speechIdle = () => queued === 0;

async function serverAudioUrl(text: string, lang: SpeechLanguage): Promise<string | null> {
  const cached = urlCache.get(text);
  if (cached) return cached;
  if (noServer.has(lang)) return null;
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 501) noServer.add(lang); // 502/503/429 are not remembered: they may pass
    if (!res.ok) return null;
    const url = URL.createObjectURL(await res.blob());
    if (urlCache.size >= URL_CACHE_MAX) {
      const [oldText, oldUrl] = urlCache.entries().next().value!;
      urlCache.delete(oldText);
      URL.revokeObjectURL(oldUrl);
    }
    urlCache.set(text, url);
    return url;
  } catch {
    return null;
  }
}

/** Plays the server audio; resolves true when it played to the end or was cancelled, false when it could not play. */
function playUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    let safety: ReturnType<typeof setTimeout> | undefined;
    const done = (ok: boolean) => {
      clearTimeout(safety);
      if (current?.audio === audio) current = null;
      resolve(ok);
    };
    current = { audio, stop: () => (audio.pause(), done(true)) };
    audio.playbackRate = rate;
    audio.ontimeupdate = () => void (lastWord = performance.now());
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.onpause = () => done(true);
    // A lost `onended` must not block the queue: give up a little after the audio should have finished.
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) safety = setTimeout(() => done(true), (audio.duration * 1000) / rate + 2000);
    };
    audio.play().catch(() => done(false)); // autoplay block or decode failure
  });
}

function speakOnDevice(text: string): Promise<void> {
  const s = synth();
  if (!s) return Promise.resolve();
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

/**
 * Speak `text`. Utterances queue in order; `interrupt` cancels whatever is speaking or queued first.
 * Resolves when this utterance ends (or immediately when speech is unavailable). Never rejects.
 */
export function speak(text: string, opts: { interrupt?: boolean } = {}): Promise<void> {
  const lang = speechLanguage(text);
  const server = typeof Audio !== "undefined" && !noServer.has(lang);
  if (!text || (!server && !synth())) return Promise.resolve();
  if (opts.interrupt) cancelSpeech();
  const mine = generation;
  queued++;
  const run = tail.then(async () => {
    try {
      if (mine !== generation) return;
      if (server) {
        const url = await serverAudioUrl(text, lang);
        if (mine !== generation) return;
        if (url && (await playUrl(url))) return;
        if (mine !== generation) return;
      }
      await speakOnDevice(text);
    } finally {
      if (mine === generation) queued--; // cancelSpeech already zeroed the count for older generations
    }
  });
  tail = run.catch(() => undefined);
  return tail;
}

export function cancelSpeech() {
  generation++;
  queued = 0;
  tail = Promise.resolve(); // an interrupting line must not wait for an in-flight fetch
  current?.stop();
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
