import { describe, expect, it } from "vitest";
import { toContext } from "@/verbi/app/view";
import { initialState } from "@/verbi/dialogue";
import type { OnboardingView, VerbiAction } from "@/verbi/screens/view";
import { advance, hearingPrefs, START } from "./flow";

// Past the language step: these walk the steps after it.
const WELCOME: OnboardingView = { screen: "onboarding", step: "welcome" };
const run = (actions: VerbiAction[]) => actions.reduce<OnboardingView | "done">((v, a) => (v === "done" ? v : advance(v, a)), WELCOME);

describe("onboarding flow", () => {
  it("starts by asking the language, then whether she uses a screen reader, then welcome", () => {
    expect(START).toMatchObject({ step: "language" });
    expect(advance(START, { type: "next" })).toBe(START);
    const reader = advance(START, { type: "set_lang", lang: "ur" });
    expect(reader).toEqual({ screen: "onboarding", step: "reader" });
    expect(advance(reader as OnboardingView, { type: "next" })).toBe(reader);
    for (const on of [true, false]) expect(advance(reader as OnboardingView, { type: "set_screen_reader", on })).toMatchObject({ step: "welcome" });
    expect(advance(reader as OnboardingView, { type: "skip" }, false)).toMatchObject({ step: "passkey" });
  });

  it("walks welcome, listen, passkey, guardian, sounds, done", () => {
    expect(run([{ type: "next" }])).toMatchObject({ step: "listen" });
    expect(run([{ type: "next" }, { type: "choose_audio", audio: "earphones" }])).toMatchObject({ step: "passkey", status: "idle" });
  });

  it("does not leave the passkey step until it is saved", () => {
    const toPasskey: VerbiAction[] = [{ type: "next" }, { type: "choose_audio", audio: "phone" }];
    expect(run([...toPasskey, { type: "next" }])).toMatchObject({ step: "passkey" });
    expect(advance({ screen: "onboarding", step: "passkey", status: "done" }, { type: "next" })).toMatchObject({ step: "guardian", pairing: "choose" });
  });

  it("shows the code, then the guardian, then the sounds", () => {
    const choose: OnboardingView = { screen: "onboarding", step: "guardian", pairing: "choose" };
    const code = advance(choose, { type: "pair", how: "code" });
    expect(code).toMatchObject({ pairing: "code", code: "472915" });
    expect(advance(code as OnboardingView, { type: "dismiss" })).toMatchObject({ pairing: "choose" });
    const paired = advance(code as OnboardingView, { type: "next" });
    expect(paired).toMatchObject({ pairing: "paired" });
    expect(advance(paired as OnboardingView, { type: "next" })).toMatchObject({ step: "sounds" });
  });

  it("ends on finish or skip", () => {
    expect(advance({ screen: "onboarding", step: "sounds" }, { type: "next" })).toBe("done");
    expect(advance(START, { type: "skip" })).toBe("done");
  });

  it("skip goes to the passkey step when no passkey is registered, to done when one is", () => {
    expect(advance(START, { type: "skip" }, false)).toMatchObject({ step: "passkey", status: "idle" });
    expect(advance({ screen: "onboarding", step: "listen" }, { type: "skip" }, false)).toMatchObject({ step: "passkey" });
    expect(advance(START, { type: "skip" }, true)).toBe("done");
    expect(advance({ screen: "onboarding", step: "passkey", status: "idle" }, { type: "skip" }, false)).toBe("done");
  });

  it("saves how to hear private things as the prefs Settings uses, and the status row shows it", () => {
    expect(hearingPrefs("earphones")).toEqual({ privacy: "private", audio: "earphones" });
    expect(hearingPrefs("phone")).toEqual({ privacy: "private", audio: "phone" });
    expect(hearingPrefs("vibration")).toEqual({ privacy: "quiet", audio: "vibration" });
    for (const choice of ["earphones", "phone", "vibration"] as const) {
      const { privacy, audio } = hearingPrefs(choice);
      expect(toContext(initialState({ privacy }), audio, null)).toMatchObject({ privacy, audio: choice });
    }
  });

  it("ignores actions that mean nothing on a step", () => {
    expect(advance(START, { type: "repeat" })).toBe(START);
  });
});
