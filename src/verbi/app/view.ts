// The glue between the dialogue engine (src/verbi/dialogue) and the screens (src/verbi/screens/view.ts):
// engine state -> the view to render, screen actions -> engine events, and the view -> the console's mirror.
// Pure: the Verbi app (VerbiApp.tsx) owns the side effects.
import type { Intent } from "@/lib/contracts";
import { screens as t } from "@/lib/i18n/live";
import { urReason } from "@/lib/i18n/ur-core-lib";
import type { ActionKey } from "@/ui/actions";
import { DEMO_FACES } from "@/ui/faces";
import type { DialogueEvent, PrivacyMode, State } from "@/verbi/dialogue";
import type { AudioRoute, ConfirmView, Detail, Person, SpeechRate, VerbiContext, VerbiView } from "@/verbi/screens/view";

// shortcut: faces for the seeded payees only (public/demo/faces); a real bank would send a photo URL with the payee.
const FACES: Record<string, string> = {
  "ali-aan": DEMO_FACES.aliAan,
  "sagar-mehmood": DEMO_FACES.sagar,
  "akif-jawad": DEMO_FACES.akif,
  "wajih-rathore": DEMO_FACES.wajih,
  "madina-store": DEMO_FACES.groceryStore,
  "bilal-ahmed": DEMO_FACES.bilalAhmed,
  "bill:LESCO": DEMO_FACES.lesco,
};

export function person(payeeId: string, name: string): Person {
  const photo = FACES[payeeId] ?? FACES[payeeId.split(":").slice(0, 2).join(":")]; // bills: "bill:<biller>:<number>"
  return photo ? { name, photo } : { name };
}

/** Screen-only state the engine doesn't model: guard question answered (by intent id), settings values. */
export type Local = { answered: string | null; rate: SpeechRate; detail: Detail; cameraTone: boolean; ear: boolean };

/** The screen for this state, or null for the camera (`camera_*`, rendered by the camera screen). */
export function toView(s: State, local: Local): VerbiView | null {
  const f = s.flow;
  const say = (reason: string) => (s.lang === "ur" ? urReason(reason) : reason); // server reasons arrive in English
  const intent = "prepared" in f ? f.prepared?.paymentIntent : undefined;
  const pay = { screen: "confirm" as const, payee: intent ? person(intent.payeeId, intent.payeeName) : { name: "" }, amount: intent?.amount ?? 0 };
  switch (s.screen) {
    case "home":
      if (s.frozen) return { screen: "frozen", kind: "frozen" };
      return { screen: "home", phase: s.phase === "idle" && s.misses > 0 ? "error" : s.phase };
    case "unlock":
      return { screen: "frozen", kind: "locked" };
    case "menu":
      return { screen: "menu" };
    case "settings":
      return { screen: "settings", rate: local.rate, detail: local.detail, cameraTone: local.cameraTone, ear: local.ear };
    case "amount_picker": {
      const to = f.kind === "ask_amount" ? f.to : undefined;
      return { screen: "amount", payee: to?.kind === "transfer" ? person(to.payee.id, to.payee.nickname) : undefined };
    }
    case "scam_xray":
      if (s.phase === "listening") return { screen: "scam", state: "listening" };
      if (f.kind === "wait" && f.for === "scam") return { screen: "scam", state: "analysing" };
      if (f.kind === "verdict") return { screen: "scam", state: "verdict", verdict: f.verdict.verdict, quote: f.quote, reasons: f.verdict.reasons.map(say).filter(Boolean) };
      return { screen: "scam", state: "input" };
    case "guard_pause": {
      const reasons = (intent?.risk.reasons ?? []).map(say);
      if (f.kind === "guardian") return local.answered === intent?.id ? { screen: "guard", reasons, state: "waiting", secondsLeft: 0 } : { screen: "guard", reasons, state: "asking" };
      if (f.kind === "done" && f.outcome === "blocked") return { screen: "guard", reasons, state: "blocked" };
      if (f.kind === "done" && f.outcome === "failed") return { ...pay, state: "failed", reason: say(f.reason ?? "") };
      return { ...pay, state: "cancelled" };
    }
    case "confirm":
      switch (f.kind) {
        case "cancel_window":
          return { ...pay, state: "cooldown", secondsLeft: f.left };
        case "confirm": // the thumbprint unlocks once the read-back has been spoken
          return { ...pay, state: s.phase === "speaking" ? "readback" : "ready" };
        case "signing":
          return { ...pay, state: "signing" };
        case "done":
          if (f.outcome === "paid") return { ...pay, state: "success" };
          return f.outcome === "cancelled" ? { ...pay, state: "cancelled" } : { ...pay, state: "failed", reason: say(f.reason ?? "") };
        default:
          return { ...pay, state: "readback" };
      }
    default:
      return null;
  }
}

const DEFAULT_AUDIO: Record<PrivacyMode, AudioRoute> = { private: "earphones", quiet: "vibration", open: "speaker" };

/** Status strip. Not chosen yet = quiet (nothing private is spoken, docs/07 rule 4). */
export function toContext(s: State, chosen: AudioRoute | null, guardian: Person | null): VerbiContext {
  const privacy = s.privacy ?? "quiet";
  const audio = privacy === "private" && (chosen === "earphones" || chosen === "phone") ? chosen : DEFAULT_AUDIO[privacy];
  return { privacy, audio, guardian, frozen: s.frozen };
}

const PICKS: Record<Exclude<ActionKey, "settings" | "talk">, Intent> = {
  balance: { type: "balance" },
  recent: { type: "history" },
  send: { type: "send_money", payee: "", amount: 0 }, // the engine asks who and how much
  bill: { type: "pay_bill" },
  scan: { type: "scan", mode: "note" }, // bills have their own tile; a QR code is "scan to pay" by voice
  check: { type: "check_message" },
  freeze: { type: "freeze" },
  help: { type: "help" },
  repeat: { type: "repeat" },
  cancel: { type: "cancel" },
};

/** A menu tile: works like saying it. */
export const pickEvent = (a: ActionKey): DialogueEvent =>
  a === "settings" ? { type: "open", screen: "settings" } : a === "talk" ? { type: "talk_start" } : { type: "intent", intent: PICKS[a] };

/** The console's mirror vocabulary (src/console/feed.ts SCREEN_STATES). */
export type MirrorState = "idle" | "listening" | "thinking" | "speaking" | "camera" | "confirm" | "holding" | "done" | "failed" | "paused";

const MIRROR_CONFIRM: Partial<Record<ConfirmView["state"], MirrorState>> = { signing: "holding", success: "done", cancelled: "done", failed: "failed" };

/** What a bystander would see: a state and the screen's title, never a name or an amount. */
export function mirrorScreen(view: VerbiView | null, title: string): { state: MirrorState; word?: string } {
  if (!view) return { state: "camera" };
  switch (view.screen) {
    case "home":
      return view.phase === "error" ? { state: "idle", word: t.home.word.error } : { state: view.phase };
    case "confirm":
      return { state: MIRROR_CONFIRM[view.state] ?? "confirm", word: title };
    case "guard":
      return { state: view.state === "blocked" ? "failed" : "paused", word: title };
    default:
      return { state: "idle", word: title };
  }
}
