// The contract between the conversation engine (src/verbi/dialogue) and the Verbi screens.
// The engine maps its state to a `VerbiView` plus a `VerbiContext`; the screens render it and report what
// the user did as a `VerbiAction`. Screens hold no conversation logic.
import type { Lang } from "@/lib/i18n/lang";
import type { ActionKey } from "@/ui/actions";
import type { FaceTone } from "@/ui/Face";

export type Privacy = "private" | "quiet" | "open";
export type AudioRoute = "earphones" | "phone" | "speaker" | "vibration";
export type Person = { name: string; photo?: string; tone?: FaceTone };

/**
 * Always-on state shown by the status strip. Privacy rule: payee names and amounts reach the screen only
 * when `privacy` is "open"; otherwise they are speech only (docs/DESIGN.md §7.10).
 */
export type VerbiContext = { privacy: Privacy; audio: AudioRoute; guardian: Person | null; frozen: boolean };

export type HomePhase = "idle" | "listening" | "thinking" | "speaking" | "error";
export type SpeechRate = "slow" | "normal" | "fast";
export type Detail = "short" | "full";
export type Verdict = "scam" | "suspicious" | "ok";

/** B1: the narrated walkthrough. Each step is one gesture the user performs. */
export type OnboardingView =
  | { screen: "onboarding"; step: "language" } // asked in both languages; choosing sends `set_lang`
  | { screen: "onboarding"; step: "reader" } // "Do you use TalkBack?"; choosing sends `set_screen_reader`
  | { screen: "onboarding"; step: "welcome" }
  | { screen: "onboarding"; step: "listen" } // choosing sends `choose_audio`
  | { screen: "onboarding"; step: "passkey"; status: "idle" | "creating" | "done" | "failed" }
  | { screen: "onboarding"; step: "guardian"; pairing: "choose" | "paired" } // paired: the face comes from ctx.guardian
  | { screen: "onboarding"; step: "guardian"; pairing: "qr" | "code"; code: string; qrSrc?: string }
  | { screen: "onboarding"; step: "sounds" };

/** B3. `payee` and `amount` are on screen only in Open mode; the read-back is spoken by the engine. */
export type ConfirmView = { screen: "confirm"; payee: Person; amount: number } & (
  | { state: "readback" } // thumbprint locked until the read-back has played once
  | { state: "ready" } // holding is local to the thumbprint; completing it sends `hold_complete`
  | { state: "mismatch"; said: Person } // the name the user said vs the account title (payee)
  | { state: "cooldown"; secondsLeft: number } // medium risk: a delay, never a deadline
  | { state: "signing" } // the OS passkey sheet is up
  | { state: "success" }
  | { state: "failed"; reason: string } // plain words, no values
  | { state: "cancelled" }
);

/** B5. Reasons are plain sentences without names or amounts (enCoreLib.risk). The guardian is ctx.guardian. */
export type GuardView = { screen: "guard"; reasons: readonly string[] } & (
  | { state: "asking" }
  | { state: "waiting"; secondsLeft: number } // 0 = still waiting: never auto-approves
  | { state: "blocked" }
  | { state: "allowed" }
);

export type VerbiView =
  | OnboardingView
  | { screen: "home"; phase: HomePhase }
  | ConfirmView
  | GuardView
  | { screen: "menu"; page?: number } // page: the first view shown; paging is local
  | { screen: "scam"; state: "input" | "listening" | "analysing" }
  | { screen: "scam"; state: "verdict"; verdict: Verdict; quote: string; reasons: readonly string[] }
  | { screen: "settings"; rate: SpeechRate; detail: Detail; cameraTone: boolean; ear: boolean; page?: number }
  | { screen: "frozen"; kind: "frozen" | "locked" }
  | { screen: "amount"; payee?: Person }; // "count it like cash"

/** Everything a screen can report. The engine decides what each means in its current state. */
export type VerbiAction =
  | { type: "talk_start" } // pressed ≥ 200 ms: listen while held
  | { type: "talk_end" }
  | { type: "talk_toggle" } // short tap or screen-reader activation: toggle listening
  | { type: "repeat" } // two-finger tap or "Say again"
  | { type: "menu" } // swipe or "Menu"
  | { type: "pick"; action: ActionKey } // a menu tile
  | { type: "unfreeze" } // the Unfreeze button: works like saying it, then the thumbprint
  | { type: "hold_complete" } // the thumbprint completed (payment, passkey creation, unlock)
  | { type: "cancel" } // stop the current payment or task
  | { type: "dismiss" } // leave this screen (receipt, menu, settings, verdict)
  | { type: "answer"; someoneAsked: boolean } // guard pause question
  | { type: "amount"; amount: number }
  | { type: "check_text"; text: string } // pasted message for Scam X-ray
  | { type: "voice_note" } // listen to a voice note played aloud
  | { type: "next" } // this step is done: onboarding steps, guardian allowed -> confirm
  | { type: "skip" } // onboarding: skip the walkthrough
  | { type: "choose_audio"; audio: AudioRoute }
  | { type: "pair"; how: "qr" | "code" }
  | { type: "set_rate"; rate: SpeechRate }
  | { type: "set_detail"; detail: Detail }
  | { type: "set_privacy"; privacy: Privacy }
  | { type: "set_camera_tone"; on: boolean }
  | { type: "set_ear"; on: boolean } // turning it on runs the one-time earpiece check first
  | { type: "set_lang"; lang: Lang } // onboarding's first step, or Settings
  | { type: "set_screen_reader"; on: boolean } // onboarding's second step, or Settings: turns self-voicing off/on
  | { type: "guardian" }; // settings: change the guardian

export type OnAction = (action: VerbiAction) => void;
