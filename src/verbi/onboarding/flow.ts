// The walkthrough's step order. The passkey step is driven by the component (it is async), everything else is here.
import { enOnboarding } from "@/lib/i18n/en-onboarding";
import type { Prefs } from "@/verbi/app/prefs";
import type { AudioRoute, OnboardingView, Privacy, VerbiAction } from "@/verbi/screens/view";

export const START: OnboardingView = { screen: "onboarding", step: "language" };

const PRIVACY: Record<AudioRoute, Privacy> = { earphones: "private", phone: "private", vibration: "quiet", speaker: "open" };

/** The "how should I tell you private things" answer as the prefs Settings and the status row use. */
export const hearingPrefs = (audio: AudioRoute): Pick<Prefs, "privacy" | "audio"> => ({ privacy: PRIVACY[audio], audio });
const PASSKEY: OnboardingView = { screen: "onboarding", step: "passkey", status: "idle" };
const CODE: OnboardingView = { screen: "onboarding", step: "guardian", pairing: "code", code: enOnboarding.demoPairingCode };

/** The next view for an action, "done" when the walkthrough ends, or the same view when the action means nothing here. */
export function advance(view: OnboardingView, action: VerbiAction, passkeyRegistered = true): OnboardingView | "done" {
  // Skipping before the passkey step must not leave the device without one: payments fail with "No passkeys available".
  if (action.type === "skip") return !passkeyRegistered && (view.step === "language" || view.step === "reader" || view.step === "welcome" || view.step === "listen") ? PASSKEY : "done";
  switch (view.step) {
    case "language":
      return action.type === "set_lang" ? { screen: "onboarding", step: "reader" } : view;
    case "reader":
      return action.type === "set_screen_reader" ? { screen: "onboarding", step: "welcome" } : view;
    case "welcome":
      return action.type === "next" ? { screen: "onboarding", step: "listen" } : view;
    case "listen":
      return action.type === "choose_audio" ? PASSKEY : view;
    case "passkey":
      return action.type === "next" && view.status === "done" ? { screen: "onboarding", step: "guardian", pairing: "choose" } : view;
    case "guardian":
      if (action.type === "pair") return CODE;
      if (action.type === "dismiss") return { screen: "onboarding", step: "guardian", pairing: "choose" };
      if (action.type === "next") return view.pairing === "paired" ? { screen: "onboarding", step: "sounds" } : { screen: "onboarding", step: "guardian", pairing: "paired" };
      return view;
    case "sounds":
      return action.type === "next" ? "done" : view;
  }
}
