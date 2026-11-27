// Family Guard alert logic (C1): what the guardian's phone shows, driven by GET /api/guard/pending polls and
// the guardian's own decision. Pure, so the state rules are unit-tested.
import { z } from "zod";
import { enCoreLib } from "@/lib/i18n/en-core-lib";

/** The fields of a PaymentIntent (docs/07) this phone needs; anything else the server sends is ignored. */
export const PendingIntent = z.object({
  id: z.string().min(1),
  amount: z.number().positive(),
  payeeName: z.string(),
  accountTitle: z.string(),
  accountTail: z.string(),
  risk: z.object({ reasons: z.array(z.string()) }),
});
export type PendingIntent = z.infer<typeof PendingIntent>;
/** GET /api/guard/pending: the awaiting intents, oldest first. */
export const PendingResponse = z.array(PendingIntent);

export type ReasonKey = "newPayee" | "large" | "onCall" | "scam" | "lateNight" | "failedBefore" | "helper";

const r = enCoreLib.risk;
const BY_TEXT = new Map<string, ReasonKey>([
  [r.newPayee, "newPayee"],
  [r.muchLarger, "large"],
  [r.larger, "large"],
  [r.onCall, "onCall"],
  [r.scamWords, "scam"],
  [r.lateNight, "lateNight"],
  [r.failedBefore, "failedBefore"],
  [r.helper, "helper"],
]);

/**
 * Risk reasons are sentences spoken to her ("You have not paid this person before."); the guardian gets short
 * facts instead. Anything unrecognised (scam-category detail, future reasons) stays off this phone.
 */
export function guardianReasons(reasons: string[]): ReasonKey[] {
  return [...new Set(reasons.flatMap((text) => BY_TEXT.get(text) ?? []))];
}

export type Outcome = "blocked" | "allowed" | "expired";
export type Phase = "incoming" | "sending" | Outcome;
export type Alert = { intent: PendingIntent; phase: Phase; failed: boolean };
export type Past = { id: string; amount: number; payee: string; outcome: Outcome; at: number };
export type GuardState = { alert: Alert | null; history: Past[] };

export type GuardEvent =
  | { type: "pending"; list: PendingIntent[]; at: number }
  | { type: "send" }
  | { type: "decided"; outcome: Outcome; at: number }
  | { type: "failed" }
  | { type: "dismiss" };

export const GUARD_IDLE: GuardState = { alert: null, history: [] };
const HISTORY_MAX = 5;
export const isFinal = (phase: Phase): phase is Outcome => phase === "blocked" || phase === "allowed" || phase === "expired";

function finish(state: GuardState, outcome: Outcome, at: number): GuardState {
  const alert = state.alert!;
  const { id, amount, accountTitle } = alert.intent;
  return {
    alert: { ...alert, phase: outcome, failed: false },
    history: [{ id, amount, payee: accountTitle, outcome, at }, ...state.history].slice(0, HISTORY_MAX),
  };
}

export function guardReducer(state: GuardState, event: GuardEvent): GuardState {
  const alert = state.alert;
  switch (event.type) {
    case "pending": {
      // Gone from the server's list without our answer: it timed out, or she cancelled.
      if (alert?.phase === "incoming" && !event.list.some((i) => i.id === alert.intent.id)) return finish(state, "expired", event.at);
      if (alert && !isFinal(alert.phase)) return state;
      // A new request replaces a finished one; one we already answered never comes back.
      const next = event.list.find((i) => !state.history.some((h) => h.id === i.id));
      return next ? { ...state, alert: { intent: next, phase: "incoming", failed: false } } : state;
    }
    case "send":
      return alert?.phase === "incoming" ? { ...state, alert: { ...alert, phase: "sending", failed: false } } : state;
    case "decided":
      return alert?.phase === "sending" ? finish(state, event.outcome, event.at) : state;
    case "failed":
      return alert?.phase === "sending" ? { ...state, alert: { ...alert, phase: "incoming", failed: true } } : state;
    case "dismiss":
      return alert && isFinal(alert.phase) ? { ...state, alert: null } : state;
  }
}
