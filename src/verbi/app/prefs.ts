// What Verbi remembers on this phone (localStorage): how private things reach her (onboarding's choice, then
// Settings) and the speech settings.
import { z } from "zod";
import { LANG_KEY, type Lang } from "@/lib/i18n/lang";
const ONBOARDED_KEY = "verbi.onboarded"; // "1" once onboarding is done on this phone (set in its onDone)

const Prefs = z.object({
  // private (earphones) when onboarding's choice was skipped: the demo is run with an earphone in
  privacy: z.enum(["private", "quiet", "open"]).catch("private"),
  audio: z.enum(["earphones", "phone", "speaker", "vibration"]).nullable().catch(null),
  rate: z.enum(["slow", "normal", "fast"]).catch("normal"),
  detail: z.enum(["short", "full"]).catch("short"),
  cameraTone: z.boolean().catch(true),
  ear: z.boolean().catch(false), // hear private things at my ear: off until the real-phone test (#36) passes
});
export type Prefs = z.infer<typeof Prefs> & { onboarded: boolean };

export const PREFS_KEY = "verbi.prefs";
export const RATE = { slow: 0.8, normal: 0.95, fast: 1.15 } as const; // tts.setRate

let cache: Prefs | undefined;
const listeners = new Set<() => void>();

function read(): Prefs {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
  } catch {} // unreadable: start from the defaults
  return { ...(Prefs.safeParse(saved).data ?? Prefs.parse({})), onboarded: localStorage.getItem(ONBOARDED_KEY) === "1" };
}

/** For useSyncExternalStore: a stable object until the next save. */
export const getPrefs = (): Prefs => (cache ??= read());

export function savePrefs({ onboarded, ...change }: Partial<Prefs>) {
  cache = { ...getPrefs(), ...change, ...(onboarded === undefined ? {} : { onboarded }) };
  const { onboarded: done, ...saved } = cache;
  localStorage.setItem(PREFS_KEY, JSON.stringify(saved));
  localStorage.setItem(ONBOARDED_KEY, done ? "1" : "0");
  listeners.forEach((l) => l());
}

/** The language is read through currentLang(); a new prefs snapshot re-renders every screen in it. */
export function saveLang(lang: Lang) {
  localStorage.setItem(LANG_KEY, lang);
  savePrefs({});
}

export function subscribePrefs(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
