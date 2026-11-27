// Munshi screen dictionaries that follow the current language on every read, so the next render shows the new one.
// Read them at render time, never into a module-level constant. The dialogue engine keeps `lang` in its own state.
import { en } from "./en";
import { enCamera } from "./en-camera";
import { enScreens } from "./en-screens";
import { currentLang, type Lang } from "./lang";
import { ur } from "./ur";
import { urCamera } from "./ur-camera";
import { urScreens } from "./ur-screens";

const live = <T extends object>(enDict: T, urDict: T): T =>
  new Proxy(enDict, { get: (_, key) => Reflect.get(currentLang() === "ur" ? urDict : enDict, key) });

export const strings = live(en, ur);
export const screens = live(enScreens, urScreens);
export const camera = live(enCamera, urCamera);
export const onboarding = live(enScreens.onboarding, urScreens.onboarding);

/** `lang` and `dir` for a Munshi screen's root: Urdu is right-to-left in the Nastaliq font (globals.css). */
export const langProps = (lang: Lang = currentLang()) => (lang === "ur" ? ({ lang: "ur", dir: "rtl" } as const) : {});
