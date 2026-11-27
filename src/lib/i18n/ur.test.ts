// Urdu mode must not fall back to English on a Munshi screen (#58): every string in the Urdu dictionaries differs
// from its English one, except the few listed here. A screen added in English only fails this test.
import { describe, expect, it } from "vitest";
import { en } from "./en";
import { enCamera } from "./en-camera";
import { enScreens } from "./en-screens";
import { ur } from "./ur";
import { urCamera } from "./ur-camera";
import { urScreens } from "./ur-screens";

/** Paths that may stay English, each with its reason. */
const SAME = [
  "home.title", // the brand name
  "modes.qr", // camera mode "QR", the same word in Urdu
  "onboarding.language", // asked before a language is known, so written in both
  "settings.ear.check", // ear mode plays English recordings only, so its check and its cover stay English
  "settings.ear.ready",
  "settings.ear.mono",
  "settings.ear.unclear",
  "ear",
];

/** Paths of string or function leaves whose Urdu is the very same value as the English. */
function untranslated(enDict: object, urDict: object, path = ""): string[] {
  return Object.entries(enDict).flatMap(([key, value]) => {
    const at = path ? `${path}.${key}` : key;
    if (SAME.some((p) => at === p || at.startsWith(`${p}.`))) return [];
    const urValue = (urDict as Record<string, unknown>)[key];
    if (value && typeof value === "object") return untranslated(value, urValue as object, at);
    return urValue === value ? [at] : [];
  });
}

describe("Urdu dictionaries", () => {
  it("translate every Munshi screen string", () => {
    expect(untranslated(enScreens, urScreens)).toEqual([]);
    expect(untranslated(enCamera, urCamera)).toEqual([]);
  });

  it("translate the shared components Munshi shows (the rest of ur.ts is bank, guardian and console)", () => {
    const { actions, notes, cash, thumbprint, status } = en;
    expect(untranslated({ actions, notes, cash, thumbprint, status }, ur)).toEqual([]);
  });

  it("catches a section left in English", () => {
    expect(untranslated(enScreens, { ...urScreens, menu: enScreens.menu })).toEqual(["menu.title", "menu.arrive"]);
  });
});
