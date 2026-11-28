// The conversation brain: a pure reducer (state, event) -> (state, effects). No timers, no I/O, no React.
// Voice only expresses intent: money moves after hold + passkey on the confirm screen, never on a spoken "yes".
import type { Intent, Payee, Txn } from "@/lib/contracts";
import { enDialogue } from "@/lib/i18n/en-dialogue";
import { urCoreLib, urReason } from "@/lib/i18n/ur-core-lib";
import { urDialogue } from "@/lib/i18n/ur-dialogue";
import { amountInWords, amountInWordsUr, parseAmount } from "@/lib/money";
import { matchPayee, type PayeeCandidate } from "@/lib/names";
import { earLines } from "@/verbi/audio/ear/clips";
import type { PrepareBody, Prepared, ScamVerdict } from "@/verbi/client";
import { spokenDate, spokenMonth } from "@/verbi/screens/camera/readback";
import type { ApiCall, CameraResult, DialogueEvent, Effect, Flow, Say, State, Target } from "./types";

type Step = { state: State; effects: Effect[] };

const NONE: Flow = { kind: "none" };
const TZ = "Asia/Karachi";
const DAY = 86_400_000;
const CANCEL_WINDOW = 10; // docs/07: medium risk gets a 10 s cancel window

// Names shared by audio/earcons.ts and audio/haptics.ts.
export const CUES = ["listenStart", "listenStop", "understood", "notUnderstood", "warning", "success", "failure", "cancelled", "tick", "locked"] as const;
type Cue = (typeof CUES)[number];

/** Earcon plus its vibration (docs/DESIGN.md §6.1: understood and tick never vibrate). */
export const cue = (name: Cue): Effect[] =>
  name === "understood" || name === "tick" ? [{ type: "earcon", name }] : [{ type: "earcon", name }, { type: "vibrate", name }];

/** What she hears, in her language: the strings, and amounts in words. */
const T = (s: State) => (s.lang === "ur" ? urDialogue : enDialogue);
const words = (s: State, amount: number) => (s.lang === "ur" ? amountInWordsUr : amountInWords)(amount);

const mayHearPrivate = (s: State) => s.privacy === "private" || s.privacy === "open";

/**
 * The single place where privacy is enforced: sensitive text is swapped for a hint when the mode does not allow it.
 * In Private mode with ear mode on, a line that has a recorded version (`ear` clips) is played at the ear instead.
 */
const say = (s: State, text: string, sensitive = false, ear?: string[]): Say =>
  sensitive && !mayHearPrivate(s)
    ? { type: "say", text: T(s).privateHidden, sensitive: false }
    : sensitive && ear && s.ear && s.privacy === "private" && s.lang === "en" // the ear clips are English recordings
      ? { type: "say", text, sensitive, ear }
      : { type: "say", text, sensitive };

/** What the payment is, said before the hold (at the ear as "send ... to this person"). */
const readBackLine = (s: State, p: Prepared) => say(s, p.paymentIntent.readBack, true, earLines.readBack(p.paymentIntent));

const api = (c: ApiCall): Effect => ({ type: "api", ...c });
const same = (s: State): Step => ({ state: s, effects: [] });
const names = (ps: Payee[]) => ps.map((p) => p.nickname);
/** "MUHAMMAD NADEEM TRADERS" -> "Muhammad Nadeem Traders": some TTS voices spell out all-caps words. */
const speakName = (x: string) => (x === x.toUpperCase() ? x.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : x);
const sentences = (reasons: string[]) => reasons.filter(Boolean).map((r) => r.trim().replace(/([^.!?۔؟])$/, "$1.")).join(" ");
/** Server reasons arrive in English (the guardian's app matches on them). */
const reasonsFor = (s: State, reasons: string[]) => (s.lang === "ur" ? reasons.map(urReason) : reasons);
/** The server says the Scam X-ray verdict in English; in Urdu it is said from the same verdict and reasons. */
const verdictLine = (s: State, v: ScamVerdict, quote: string) =>
  s.lang === "ur"
    ? [urCoreLib.verdict[v.verdict], sentences(reasonsFor(s, v.reasons)), v.verdict === "scam" ? urCoreLib.scamAdvice : "", urCoreLib.quote(quote.replace(/\s+/g, " ").trim().slice(0, 200))]
        .filter(Boolean)
        .join(" ")
    : v.say;

/** The flow's pending API call, so late or stale results are ignored. */
function waitingFor(f: Flow): ApiCall["call"] | null {
  switch (f.kind) {
    case "parse":
      return "intent";
    case "wait":
      return f.for === "history" ? "transactions" : f.for;
    case "resolve":
      return "payees";
    case "prepare":
      return "prepare";
    case "signing":
      return "confirm";
    case "guardian":
      return "guardian";
    default:
      return null;
  }
}

const MONEY_FLOWS = new Set<Flow["kind"]>(["resolve", "ask_payee", "ask_amount", "prepare", "cancel_window", "guardian", "confirm", "signing"]);

export function reduce(s: State, e: DialogueEvent): Step {
  const step = handle(s, e);
  const says = step.effects.filter((x): x is Say => x.type === "say");
  const busy = step.effects.some((x) => x.type === "api" && x.call !== "guardian"); // the guardian wait is not "thinking"
  const nav: Effect[] = step.state.screen !== s.screen ? [{ type: "navigate", screen: step.state.screen }] : [];
  return {
    state: {
      ...step.state,
      phase: busy ? "thinking" : says.length ? "speaking" : step.state.phase,
      lastSaid: says.length ? says : step.state.lastSaid,
      // Only the two question flows; not after silence or a mic error, so a quiet user is not asked again forever.
      expectsAnswer:
        (says.length ? e.type !== "no_speech" && e.type !== "speech_error" : step.state.expectsAnswer) &&
        (step.state.flow.kind === "ask_payee" || step.state.flow.kind === "ask_amount"),
    },
    effects: [...nav, ...step.effects],
  };
}

function handle(s: State, e: DialogueEvent): Step {
  const f = s.flow;
  switch (e.type) {
    case "talk_start":
      return { state: { ...s, phase: "listening", expectsAnswer: false }, effects: [{ type: "silence" }, { type: "listen", on: true }, ...cue("listenStart")] };
    case "talk_end":
      return { state: { ...s, phase: "thinking" }, effects: [{ type: "listen", on: false }, ...cue("listenStop")] };
    case "spoken":
      if (s.phase !== "speaking") return same(s);
      // A question has been said: open the mic so she can answer without holding. Voice still never authorises a payment.
      if (e.listen && s.expectsAnswer) return { state: { ...s, phase: "listening", expectsAnswer: false }, effects: [{ type: "listen", on: true, auto: true }, ...cue("listenStart")] };
      return { state: { ...s, phase: "idle", expectsAnswer: false }, effects: [] };
    case "heard":
      return heard(s, e.text);
    case "no_speech":
      return miss(s, T(s).noSpeech);
    case "speech_error":
      if (e.error === "unsupported") return menuMode(s, T(s).voiceUnavailable);
      if (e.error === "denied" || e.error === "no_mic") return { state: { ...s, phase: "idle" }, effects: [say(s, T(s).micDenied)] };
      return miss(s, T(s).notUnderstood);
    case "intent":
      return intent(s, e.intent);
    case "understood": {
      if (f.kind !== "parse") return same(s);
      const i = e.result.intent;
      // cancel/repeat/help/unknown act on what was going on before (camera, history...); anything else starts fresh.
      const keep = i.type === "cancel" || i.type === "repeat" || i.type === "help" || i.type === "unknown";
      return intent({ ...s, flow: keep ? f.back : NONE }, i);
    }
    case "summary":
      if (waitingFor(f) !== "summary") return same(s);
      return { state: { ...s, frozen: e.summary.frozen ?? s.frozen, flow: NONE }, effects: [say(s, T(s).balance(words(s, e.summary.balance)), true, earLines.balance(e.summary.balance))] };
    case "history":
      if (waitingFor(f) !== "transactions") return same(s);
      if (!e.txns.length) return { state: { ...s, flow: NONE }, effects: [say(s, T(s).historyNone)] };
      return {
        state: { ...s, flow: { kind: "history", items: e.txns, index: 0, now: e.now } },
        effects: [say(s, T(s).historyIntro(e.txns.length)), ...readTxn(s, e.txns[0], e.now)],
      };
    case "payees":
      return f.kind === "resolve" ? findPayee(s, f.name, e.payees, f.amount) : same(s);
    case "prepared":
      return f.kind === "prepare" ? onPrepared(s, e.prepared) : same(s);
    case "scam_verdict":
      if (f.kind !== "wait" || f.for !== "scam") return same(s);
      // Kept for the Scam X-ray verdict screen; like "none", the next request starts fresh.
      return { state: { ...s, flow: { kind: "verdict", quote: f.text ?? "", verdict: e.verdict } }, effects: [...cue(e.verdict.verdict === "ok" ? "understood" : "warning"), say(s, verdictLine(s, e.verdict, f.text ?? ""))] };
    case "guardian": {
      if (f.kind !== "guardian" || f.prepared.paymentIntent.id !== e.intentId) return same(s);
      if (e.decision === "block") return done(s, "blocked", f.prepared, [...cue("failure"), say(s, T(s).guardianBlocked)]);
      return {
        state: { ...s, screen: "confirm", flow: { kind: "confirm", prepared: f.prepared } },
        effects: [...cue("understood"), say(s, T(s).guardianAllowed), readBackLine(s, f.prepared), say(s, T(s).holdToPay)],
      };
    }
    case "tick": {
      if (f.kind !== "cancel_window") return same(s);
      if (f.left > 1) return { state: { ...s, flow: { ...f, left: f.left - 1 } }, effects: cue("tick") };
      return { state: { ...s, flow: { kind: "confirm", prepared: f.prepared } }, effects: [{ type: "timer_stop" }, say(s, T(s).holdToPay)] };
    }
    case "hold_complete":
      if (f.kind === "unlock") return { state: { ...s, flow: { kind: "wait", for: "unfreeze" } }, effects: [api({ call: "unfreeze" })] };
      if (f.kind !== "confirm") return same(s);
      return { state: { ...s, flow: { kind: "signing", prepared: f.prepared } }, effects: [api({ call: "confirm", prepared: f.prepared })] };
    case "account":
      if (f.kind !== "wait" || (f.for !== "freeze" && f.for !== "unfreeze")) return same(s);
      if (e.frozen) return { state: { ...s, frozen: true, flow: NONE }, effects: [...cue("locked"), say(s, T(s).frozenNow)] };
      return { state: { ...s, frozen: false, flow: NONE, screen: "home" }, effects: [...cue("success"), say(s, T(s).unfrozen)] };
    case "confirmed": {
      if (f.kind !== "signing") return same(s);
      const { amount, payeeName } = f.prepared.paymentIntent;
      if (!e.result.ok) return done(s, "failed", f.prepared, [...cue("failure"), say(s, T(s).failed(sentences(reasonsFor(s, [e.result.reason ?? ""]))))], e.result.reason);
      const receipt = e.result.txn ? [say(s, T(s).receipt(e.result.txn.id.replace(/[^a-z0-9]/gi, "").slice(-4)), true)] : [];
      return done(s, "paid", f.prepared, [...cue("success"), say(s, T(s).paid(words(s, amount), payeeName), true, earLines.paid(amount)), ...receipt]);
    }
    case "api_error":
      if (waitingFor(f) !== e.call) return same(s);
      // After the passkey we cannot know whether the bank executed it, so never claim "no money was sent".
      if (f.kind === "signing") return done(s, "failed", f.prepared, [...cue("failure"), say(s, T(s).confirmUnknown)]);
      if (f.kind === "guardian") return done(s, "failed", f.prepared, [...cue("failure"), say(s, T(s).paymentError)]);
      if (f.kind === "parse") return { state: { ...s, flow: f.back }, effects: [...cue("failure"), say(s, T(s).error)] };
      // Fingerprint cancelled or refused: stay on the thumbprint so she can try again (or say cancel).
      if (f.kind === "wait" && f.for === "unfreeze") return { state: { ...s, flow: { kind: "unlock" } }, effects: [...cue("failure"), say(s, T(s).unfreezeFailed)] };
      return { state: { ...s, flow: NONE }, effects: [...cue("failure"), say(s, MONEY_FLOWS.has(f.kind) ? T(s).paymentError : T(s).error)] };
    case "camera_result":
      return f.kind === "camera" ? cameraResult(s, e.result) : same(s);
    case "choose_payee": {
      const payee = f.kind === "ask_payee" && f.pool.find((p) => p.id === e.payeeId);
      if (!payee || f.kind !== "ask_payee") return same(s);
      // Picked by face, nothing was said: check the title against the saved nickname instead.
      return withPayee({ ...s, misses: 0 }, matchPayee(payee.nickname, [payee]).candidates[0], f.amount);
    }
    case "choose_amount":
      return f.kind === "ask_amount" && e.amount > 0 ? withAmount({ ...s, misses: 0 }, f.to, e.amount) : same(s);
    case "dismiss": {
      if (f.kind === "signing") return cancel(s); // too late to leave: the result is on its way
      const step = MONEY_FLOWS.has(f.kind) ? cancel(s) : { state: { ...s, flow: NONE }, effects: [] };
      return { state: { ...step.state, screen: "home" }, effects: [...micOff(s), ...step.effects] };
    }
    case "set_on_call":
      return same({ ...s, onCall: e.onCall });
    case "set_privacy":
      return same({ ...s, privacy: e.privacy });
    case "set_frozen":
      return same({ ...s, frozen: e.frozen });
    case "set_lang":
      return same({ ...s, lang: e.lang });
    case "set_ear":
      return same({ ...s, ear: e.on });
    case "open":
      return same({ ...s, screen: e.screen });
  }
}

/** Words that must work in every state, instantly and without the server. */
function quickIntent(text: string): Intent | "next" | null {
  const x = text.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  if (/\b(cancel|stop)\b/.test(x) || /^(no|enough|never ?mind|go back)$/.test(x)) return { type: "cancel" };
  if (/\brepeat\b|\bsay (it|that) again\b/.test(x) || /^(again|once more|pardon|what)$/.test(x)) return { type: "repeat" };
  if (/^(help|what can i say)$/.test(x)) return { type: "help" };
  if (/^(next|skip|next one|go on|continue)$/.test(x)) return "next";
  return null;
}

/** "khol" alone is too loose ("balance khol ke batao"): it needs a transfer/account word or a very short utterance. */
function asksUnfreeze(text: string): boolean {
  if (/\bun ?(freeze|lock)\b|(?<![؀-ۿ])ان ?(فریز|لاک)/i.test(text)) return true;
  if (!/کھول|\bkhol/i.test(text)) return false;
  return /raqam|paisa|paise|transfer|account|bhejna|رقم|پیسے|اکاؤنٹ|ٹرانسفر|بھیجنا/i.test(text) || text.trim().split(/\s+/).length <= 3;
}

function heard(s: State, text: string): Step {
  const f = s.flow;
  const quick = quickIntent(text);
  if (quick === "next") return f.kind === "history" ? historyNext(s, f) : toServer(s, text);
  if (quick) return intent(s, quick);
  // There is no "unfreeze" intent (docs/07): asking for it while frozen opens the thumbprint (B9 locked).
  if (s.frozen && asksUnfreeze(text)) return { state: { ...s, screen: "unlock", flow: { kind: "unlock" } }, effects: cue("understood") };
  // On Scam X-ray, what is heard is the message to check (a voice note played aloud): outside text, never a request.
  if (s.screen === "scam_xray") return intent(s, { type: "check_message", text });
  switch (f.kind) {
    case "ask_amount": {
      const amount = parseAmount(text);
      if (amount && amount > 0) return withAmount({ ...s, misses: 0 }, f.to, amount);
      if (s.misses + 1 >= 2) return menuMode(s, T(s).menuMode); // noise must not reopen the mic forever
      return { state: { ...s, misses: s.misses + 1, screen: "amount_picker" }, effects: [...cue("notUnderstood"), say(s, T(s).countLikeCash)] };
    }
    case "ask_payee":
      return answerPayee(s, text, f);
    // A payment is open: other talk must not silently drop it.
    case "confirm":
      return { state: s, effects: [say(s, T(s).holdToPay)] };
    case "guardian":
      return { state: s, effects: [say(s, T(s).guardianWaiting)] };
    case "prepare":
    case "cancel_window":
    case "signing":
      return { state: s, effects: [say(s, T(s).pleaseWait)] };
    default:
      return toServer(s, text);
  }
}

const toServer = (s: State, text: string): Step => ({
  state: { ...s, flow: { kind: "parse", back: s.flow } },
  effects: [api({ call: "intent", text, onCall: s.onCall, lang: s.lang })],
});

function intent(s0: State, i: Intent): Step {
  const s = i.type === "unknown" ? s0 : { ...s0, misses: 0 };
  const home = { ...s, screen: "home" as const };
  switch (i.type) {
    case "cancel":
      return cancel(s);
    case "repeat":
      return { state: s, effects: s.lastSaid.length ? [{ type: "silence" }, ...s.lastSaid] : [say(s, T(s).nothingToRepeat)] };
    case "help":
      return { state: s, effects: [say(s, T(s).help)] };
    case "unknown":
      return miss(s, T(s).unknown);
    case "balance":
      return { state: { ...home, flow: { kind: "wait", for: "summary" } }, effects: [...cue("understood"), api({ call: "summary" })] };
    case "history":
      return {
        state: { ...home, flow: { kind: "wait", for: "history" } },
        effects: [...cue("understood"), api({ call: "transactions", query: { count: i.count, day: i.day, payee: i.payee } })],
      };
    case "send_money":
      if (s.frozen) return { state: { ...home, flow: NONE }, effects: [...cue("failure"), say(s, T(s).frozen)] };
      // Always fetch payees fresh: a new payee may have been added since the last request.
      return { state: { ...home, flow: { kind: "resolve", name: i.payee, amount: i.amount } }, effects: [...cue("understood"), api({ call: "payees" })] };
    case "pay_bill":
    case "scan": {
      const mode = i.type === "pay_bill" ? "bill" : i.mode;
      const line = mode === "bill" ? T(s).scanBill : mode === "note" ? T(s).scanNote : T(s).scanQr;
      return { state: { ...s, screen: `camera_${mode}` as const, flow: { kind: "camera", mode } }, effects: [...cue("understood"), say(s, line)] };
    }
    case "check_message":
      if (!i.text) return { state: { ...s, screen: "scam_xray", flow: NONE }, effects: [say(s, T(s).pasteMessage)] };
      return { state: { ...s, flow: { kind: "wait", for: "scam", text: i.text } }, effects: [...cue("understood"), api({ call: "scam", text: i.text })] };
    case "freeze": // frozen only once the bank says so
      return { state: { ...home, flow: { kind: "wait", for: "freeze" } }, effects: [...cue("understood"), api({ call: "freeze" })] };
  }
}

// An auto-opened mic must not outlive Cancel and transcribe Munshi's own "Cancelled".
const micOff = (s: State): Effect[] => (s.phase === "listening" ? [{ type: "listen", on: false, discard: true }] : []);

function cancel(s: State): Step {
  const f = s.flow;
  if (f.kind === "signing") return { state: s, effects: [say(s, T(s).tooLateToCancel)] }; // the signed request is already with the bank
  const stopTimer: Effect[] = f.kind === "cancel_window" ? [{ type: "timer_stop" }] : [];
  const effects: Effect[] = [...micOff(s), { type: "silence" }, ...stopTimer, ...cue("cancelled")];
  if (f.kind === "cancel_window" || f.kind === "guardian" || f.kind === "confirm") return done(s, "cancelled", f.prepared, [...effects, say(s, T(s).cancelled)]);
  const line = MONEY_FLOWS.has(f.kind) ? T(s).cancelled : T(s).stopped;
  return { state: { ...s, flow: NONE, screen: "home" }, effects: [...effects, say(s, line)] };
}

const done = (s: State, outcome: "paid" | "failed" | "cancelled" | "blocked", prepared: Prepared, effects: Effect[], reason?: string): Step => ({
  state: { ...s, flow: { kind: "done", outcome, prepared, reason } },
  effects,
});

function miss(s: State, line: string): Step {
  if (s.misses + 1 >= 2) return menuMode(s, T(s).menuMode);
  return { state: { ...s, misses: s.misses + 1 }, effects: [...cue("notUnderstood"), say(s, line)] };
}

const menuMode = (s: State, line: string): Step => ({
  state: { ...s, misses: 0, flow: NONE, screen: "menu" },
  effects: [...cue("notUnderstood"), say(s, line)],
});

// ---- history ----

function dayLabel(s: State, ts: string, now: number): string {
  const day = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(ms);
  const at = Date.parse(ts);
  if (day(at) === day(now)) return T(s).today;
  if (day(at) === day(now - DAY)) return T(s).yesterday;
  return T(s).onDate(new Intl.DateTimeFormat(s.lang === "ur" ? "ur-PK" : "en-GB", { timeZone: TZ, day: "numeric", month: "long" }).format(at));
}

/** Memos are outside text: quoted, never parsed for commands. Flagged ones get a warning first. */
function readTxn(s: State, x: Txn, now: number): Effect[] {
  const when = dayLabel(s, x.ts, now);
  const amount = words(s, x.amount);
  const who = speakName(x.counterparty);
  const main = x.direction === "out" ? T(s).paidTo(when, amount, who) : T(s).gotFrom(when, amount, who);
  const memo = x.memo ? ` ${x.flaggedMemo ? T(s).memoFlagged(x.memo) : T(s).memo(x.memo)}` : "";
  return [...(x.flaggedMemo ? cue("warning") : []), say(s, main + memo, true)];
}

function historyNext(s: State, f: Extract<Flow, { kind: "history" }>): Step {
  const index = f.index + 1;
  if (index >= f.items.length) return { state: { ...s, flow: NONE }, effects: [say(s, T(s).historyEnd)] };
  return { state: { ...s, flow: { ...f, index } }, effects: readTxn(s, f.items[index], f.now) };
}

// ---- send money ----

// Never guess (names.ts decides): a match is used, close candidates become a question.
const closest = (c: PayeeCandidate[]) => c.slice(0, 3).map((x) => x.payee);

function findPayee(s: State, name: string, payees: Payee[], amount: number): Step {
  const ask = (pool: Payee[], line: string): Step => ({ state: { ...s, flow: { kind: "ask_payee", amount, pool } }, effects: [say(s, line)] });
  if (!name.trim()) return ask(payees, T(s).whoToPay);
  const m = matchPayee(name, payees);
  if (m.status === "match") return withPayee(s, m.candidates[0], amount);
  if (m.status === "none") return ask(payees, T(s).notFound(name));
  return ask(closest(m.candidates), T(s).whichOne(names(closest(m.candidates))));
}

function answerPayee(s: State, text: string, f: Extract<Flow, { kind: "ask_payee" }>): Step {
  const m = matchPayee(text, f.pool);
  if (m.status === "match") return withPayee({ ...s, misses: 0 }, m.candidates[0], f.amount);
  const pool = closest(m.candidates);
  if (m.status === "ambiguous" && pool.length < f.pool.length)
    return { state: { ...s, flow: { ...f, pool } }, effects: [say(s, T(s).whichOne(names(pool)))] };
  return miss(s, f.pool.length <= 3 ? T(s).sayOneName(names(f.pool)) : T(s).notFound(text));
}

function withPayee(s: State, { payee, titleMismatch }: PayeeCandidate, amount: number): Step {
  const to: Target = { kind: "transfer", payee };
  const warn: Effect[] = titleMismatch
    ? [...cue("warning"), say(s, T(s).mismatch(payee.nickname, speakName(payee.accountTitle)), true)]
    : [];
  const next =
    amount > 0
      ? withAmount(s, to, amount)
      : { state: { ...s, flow: { kind: "ask_amount", to } as Flow }, effects: [say(s, T(s).howMuch(payee.nickname))] };
  return { state: next.state, effects: [...warn, ...next.effects] };
}

function withAmount(s: State, to: Target, amount: number): Step {
  const body: PrepareBody =
    to.kind === "transfer"
      ? { kind: "transfer", payeeId: to.payee.id, amount, onCall: s.onCall }
      : { kind: "qr", qr: to.qr.raw, amount, onCall: s.onCall };
  return prepare(s, body);
}

function prepare(s: State, body: PrepareBody): Step {
  if (s.frozen) return { state: { ...s, flow: NONE, screen: "home" }, effects: [...cue("failure"), say(s, T(s).frozen)] };
  return { state: { ...s, flow: { kind: "prepare" } }, effects: [api({ call: "prepare", body: { ...body, lang: s.lang } })] };
}

function onPrepared(s: State, prepared: Prepared): Step {
  const { risk } = prepared.paymentIntent;
  const reasons = sentences(reasonsFor(s, risk.reasons));
  if (risk.level === "blocked") return done(s, "blocked", prepared, [...cue("failure"), say(s, T(s).blocked(reasons))]);
  if (risk.level === "high" || risk.requiresGuardian)
    return {
      state: { ...s, screen: "guard_pause", flow: { kind: "guardian", prepared } },
      effects: [...cue("warning"), say(s, T(s).guardPause(reasons)), api({ call: "guardian", intentId: prepared.paymentIntent.id })],
    };
  const confirm = { ...s, screen: "confirm" as const };
  if (risk.level === "medium") {
    const left = risk.cooldownSeconds || CANCEL_WINDOW;
    return {
      state: { ...confirm, flow: { kind: "cancel_window", prepared, left } },
      effects: [readBackLine(s, prepared), ...cue("warning"), say(s, T(s).cancelWindow(reasons, left)), { type: "timer", seconds: left }],
    };
  }
  return { state: { ...confirm, flow: { kind: "confirm", prepared } }, effects: [readBackLine(s, prepared), say(s, T(s).holdToPay)] };
}

// ---- camera ----

function cameraResult(s: State, r: CameraResult): Step {
  switch (r.mode) {
    case "note":
      return { state: s, effects: [...cue("success"), say(s, T(s).note(words(s, r.note)))] }; // stay: the next note can be scanned
    case "bill": {
      const { bill } = r;
      const line = say(s, T(s).bill(bill.biller, spokenMonth(bill.month, s.lang), words(s, bill.amountDue), spokenDate(bill.dueDate, s.lang)), true);
      const next = prepare(s, { kind: "bill", bill: { biller: bill.biller, consumerNumber: bill.consumerNumber }, amount: bill.amountDue, onCall: s.onCall });
      return { state: next.state, effects: [line, ...next.effects] };
    }
    case "qr": {
      const { qr } = r;
      if (!qr.valid) return { state: s, effects: [...cue("failure"), say(s, T(s).qrBad)] };
      const line = say(s, qr.payeeName ? T(s).qrFor(qr.payeeName) : T(s).qrNoName, true);
      if (qr.amount && qr.amount > 0) {
        const next = withAmount(s, { kind: "qr", qr }, qr.amount);
        return { state: next.state, effects: [line, ...next.effects] };
      }
      // The amount is asked by voice, so back to the talk surface (the camera has no talk target).
      return { state: { ...s, screen: "home", flow: { kind: "ask_amount", to: { kind: "qr", qr } } }, effects: [line, say(s, T(s).howMuchShop)] };
    }
  }
}
