import type { BillInfo, Intent, Payee, QrInfo, Txn } from "@/lib/contracts";
import type {
  AccountSummary,
  ConfirmResult,
  GuardianDecision,
  IntentResult,
  PrepareBody,
  Prepared,
  ScamVerdict,
  TxnQuery,
} from "@/verbi/client";
import type { EarconName } from "@/verbi/audio/earcons";
import type { HapticName } from "@/verbi/audio/haptics";
import type { SpeechError } from "@/verbi/speech";
import type { Lang } from "@/lib/i18n/lang";

export type Phase = "idle" | "listening" | "thinking" | "speaking";
/** private = earphones or phone at ear; quiet = tones only; open = speaker by choice. null = not chosen yet. */
export type PrivacyMode = "private" | "quiet" | "open";
export type ScanMode = "bill" | "note" | "qr";
/** unlock = frozen account, thumbprint to unfreeze (B9 "locked"). */
export type Screen =
  | "home"
  | "menu"
  | "settings"
  | "confirm"
  | "guard_pause"
  | "scam_xray"
  | "amount_picker"
  | "unlock"
  | `camera_${ScanMode}`;

export type ApiCall =
  | { call: "intent"; text: string; onCall: boolean; lang: Lang }
  | { call: "summary" }
  | { call: "transactions"; query: TxnQuery }
  | { call: "payees" }
  | { call: "prepare"; body: PrepareBody }
  | { call: "confirm"; prepared: Prepared }
  | { call: "scam"; text: string }
  | { call: "guardian"; intentId: string }
  | { call: "freeze" }
  | { call: "unfreeze" }; // signs with the passkey

/**
 * `sensitive` = contains private values and was allowed by the privacy mode (route it to the private channel).
 * `ear` = ear mode: play these recorded clips (public/audio/en) at the ear instead of speaking `text`.
 */
export type Say = { type: "say"; text: string; sensitive: boolean; ear?: string[] };

export type Effect =
  | Say
  | { type: "silence" } // stop speaking now (barge-in, cancel)
  | { type: "earcon"; name: EarconName } // playEarcon(name)
  | { type: "vibrate"; name: HapticName } // haptic(name)
  | { type: "navigate"; screen: Screen }
  | { type: "listen"; on: boolean; auto?: boolean; discard?: boolean } // auto: opened by Munshi after a question, so it ends itself; discard (on:false): Cancel, drop the audio and any result
  | { type: "timer"; seconds: number } // runtime sends one `tick` per second until `timer_stop`
  | { type: "timer_stop" }
  | ({ type: "api" } & ApiCall);

export type CameraResult = { mode: "bill"; bill: BillInfo } | { mode: "note"; note: number } | { mode: "qr"; qr: QrInfo };

export type DialogueEvent =
  // voice
  | { type: "talk_start" } // push-to-talk down
  | { type: "talk_end" } // push-to-talk up
  | { type: "heard"; text: string } // final transcript (or a dev-injected utterance)
  | { type: "no_speech" }
  | { type: "speech_error"; error: SpeechError }
  | { type: "spoken"; listen?: boolean } // TTS queue drained; `listen`: the session allows opening the mic after a question
  // screens and gestures (menu picks, two-finger repeat, cancel gesture, Scam X-ray text)
  | { type: "intent"; intent: Intent }
  | { type: "hold_complete" } // thumbprint hold finished on the confirm screen
  | { type: "camera_result"; result: CameraResult }
  | { type: "choose_payee"; payeeId: string } // faces picker
  | { type: "choose_amount"; amount: number } // "count it like cash" picker
  | { type: "dismiss" } // leave the current screen (closes camera, receipt)
  | { type: "set_on_call"; onCall: boolean }
  | { type: "set_privacy"; privacy: PrivacyMode }
  | { type: "set_ear"; on: boolean } // Settings: hear private things at my ear
  | { type: "set_lang"; lang: Lang } // Settings changed the language
  | { type: "open"; screen: "menu" | "settings" } // swipe to the menu, or the menu's Settings tile
  // api results (dispatched by the runtime)
  | { type: "account"; frozen: boolean } // freeze / unfreeze answered
  | { type: "understood"; result: IntentResult }
  | { type: "summary"; summary: AccountSummary }
  | { type: "set_frozen"; frozen: boolean } // the bank still has transfers frozen (read on open)
  | { type: "history"; txns: Txn[]; now: number }
  | { type: "payees"; payees: Payee[] }
  | { type: "prepared"; prepared: Prepared }
  | { type: "confirmed"; result: ConfirmResult }
  | { type: "scam_verdict"; verdict: ScamVerdict }
  | { type: "guardian"; intentId: string; decision: GuardianDecision }
  | { type: "api_error"; call: ApiCall["call"] }
  | { type: "tick" };

/** Who gets paid when only the amount is missing. */
export type Target = { kind: "transfer"; payee: Payee } | { kind: "qr"; qr: QrInfo };

export type Flow =
  | { kind: "none" }
  | { kind: "parse"; back: Flow } // utterance is with the intent parser; `back` = what it interrupted
  | { kind: "wait"; for: "summary" | "history" | "scam" | "freeze" | "unfreeze"; text?: string } // text: the message being checked
  | { kind: "verdict"; quote: string; verdict: ScamVerdict } // Scam X-ray answered
  | { kind: "unlock" } // frozen: waiting for the thumbprint that unfreezes
  | { kind: "resolve"; name: string; amount: number } // waiting for payees
  | { kind: "ask_payee"; amount: number; pool: Payee[] } // pool = everyone (open question) or the close matches
  | { kind: "ask_amount"; to: Target }
  | { kind: "camera"; mode: ScanMode }
  | { kind: "prepare" }
  | { kind: "cancel_window"; prepared: Prepared; left: number }
  | { kind: "guardian"; prepared: Prepared }
  | { kind: "confirm"; prepared: Prepared }
  | { kind: "signing"; prepared: Prepared }
  | { kind: "done"; outcome: "paid" | "failed" | "cancelled" | "blocked"; prepared?: Prepared; reason?: string } // reason: the bank's, when failed
  | { kind: "history"; items: Txn[]; index: number; now: number };

export type State = {
  phase: Phase;
  screen: Screen;
  flow: Flow;
  misses: number; // not understood in a row; 2 -> menu mode
  lastSaid: Say[]; // for "repeat"
  onCall: boolean;
  privacy: PrivacyMode | null; // null until onboarding: nothing sensitive is spoken
  ear: boolean; // ear mode: in Private mode, private lines play at the ear from recorded clips
  frozen: boolean;
  expectsAnswer: boolean; // the last line was a question (ask_payee / ask_amount): listen once it has been spoken
  lang: Lang; // what Munshi speaks; the session starts it from currentLang()
};

export const initialState = (over: Partial<State> = {}): State => ({
  phase: "idle",
  screen: "home",
  flow: { kind: "none" },
  misses: 0,
  lastSaid: [],
  onCall: false,
  privacy: null,
  ear: false,
  frozen: false,
  expectsAnswer: false,
  lang: "en",
  ...over,
});
