// Current app language. "ur" only when FLAGS.urdu is on and the user picked Urdu.
import { FLAGS } from "@/config/app";

export type Lang = "en" | "ur";
export const LANG_KEY = "verbi.lang";

export function currentLang(): Lang {
  if (!FLAGS.urdu || typeof localStorage === "undefined") return "en";
  return localStorage.getItem(LANG_KEY) === "ur" ? "ur" : "en";
}
