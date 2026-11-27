// Payment lifecycle: prepare (risk, read-back, guardian request) -> guardian decision -> authorize (bound passkey) -> execute.
// Server-held intents: the client only ever sends an intent id and an assertion, so it can't change what gets paid.
import { randomBytes, randomUUID } from "node:crypto";
import type { AuthenticationResponseJSON, PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";
import type { Payee, PaymentIntent, RiskAssessment } from "@/lib/contracts";
import { en } from "@/lib/i18n/en-server";
import type { Lang } from "@/lib/i18n/lang";
import { urServer } from "@/lib/i18n/ur-server";
import { amountInWords, amountInWordsUr } from "@/lib/money";
import { matchPayee } from "@/lib/names";
import { assessRisk } from "@/server/guard/risk";
import { getBank, logBank, type BankResult } from "@/server/bank/adapter";
import { ACCOUNT } from "@/server/bank/seed";
import { appendEvent } from "@/server/events";
import {
  CHALLENGE_TTL_SECONDS,
  paymentAuthOptions,
  verifyPaymentAssertion,
  type AssertionFailure,
  type Rp,
  type StoredCredential,
} from "@/server/passkey/webauthn";
import { getStore } from "@/server/store/store";

const RECORD_TTL_SECONDS = 3600; // the intent record outlives its 60 s approval window for status lookups
const GUARDIAN_WINDOW_SECONDS = 300; // how long the guardian has to decide
const intentKey = (id: string) => `pay:${id}`;
const liveKey = (id: string) => `pay:live:${id}`; // exists only while the intent may be approved; Store.take burns it
const GUARD_QUEUE = "guard:queue";
const FAILED_KEY = "guard:failed";
const FAILED_MEMORY_SECONDS = 900; // failed approvals raise risk (3 = blocked) for 15 minutes, then are forgotten
/** Scam phrases heard in recent utterances (set by the intent route; a risk input). */
export const SCAM_PHRASES_KEY = "guard:scam-phrases";

export type PayeeResolution = { payee: Payee } | { candidates: Payee[] };

/** A spoken name via names.ts. Never guesses: low confidence returns the candidates to ask about. */
export function resolveName(spoken: string, payees: Payee[]): PayeeResolution {
  const match = matchPayee(spoken, payees);
  if (match.status === "match") return { payee: match.candidates[0].payee };
  return { candidates: match.candidates.slice(0, 3).map((c) => c.payee) };
}

/** A payee id, else a spoken name. */
export function resolvePayee(ref: string, payees: Payee[]): PayeeResolution {
  const byId = payees.find((p) => p.id === ref);
  return byId ? { payee: byId } : resolveName(ref, payees);
}

export type Draft = { kind: PaymentIntent["kind"]; payee: Payee; amount: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** What the payment is, spoken before the hold. The client adds the risk warnings and "hold to pay" itself. */
function readBack(i: Omit<PaymentIntent, "readBack">, lang: Lang): string {
  const t = lang === "ur" ? urServer : en;
  const amount = (lang === "ur" ? amountInWordsUr : amountInWords)(i.amount);
  const what =
    i.kind === "bill"
      ? t.payment.bill(amount, i.payeeName, i.accountTail)
      : i.kind === "qr"
        ? t.payment.qr(amount, i.payeeName, i.accountTail)
        : t.payment.transfer(amount, i.payeeName, i.accountTitle, i.accountTail);
  const mismatch = i.kind === "transfer" && norm(i.accountTitle) !== norm(i.payeeName) ? t.payment.titleMismatch(i.accountTitle, i.payeeName) : "";
  return mismatch ? `${what} ${mismatch}` : what;
}

export async function getIntent(id: string) {
  return getStore().get<PaymentIntent>(intentKey(id));
}
export async function saveIntent(intent: PaymentIntent) {
  await getStore().set(intentKey(intent.id), intent, { ttlSeconds: RECORD_TTL_SECONDS });
}
/** Opens the single-use approval window: 60 s, never past the signed expiresAt. */
async function arm(intent: PaymentIntent) {
  const untilExpiry = Math.ceil((Date.parse(intent.expiresAt) - Date.now()) / 1000);
  await getStore().set(liveKey(intent.id), 1, { ttlSeconds: Math.max(1, Math.min(CHALLENGE_TTL_SECONDS, untilExpiry)) });
}

/** Builds, stores and (when pending) arms an intent. */
export async function createIntent(draft: Draft, risk: RiskAssessment, status: PaymentIntent["status"], lang: Lang = "en"): Promise<PaymentIntent> {
  const { payee } = draft;
  // The client signs the challenge it got from prepare after the guardian allows, so a guardian intent's signed
  // expiry covers the wait; its 60 s approval window opens only when the guardian allows (arm).
  const ttl = status === "awaiting_guardian" ? GUARDIAN_WINDOW_SECONDS : CHALLENGE_TTL_SECONDS;
  const base = {
    id: randomUUID(),
    kind: draft.kind,
    payeeId: payee.id,
    payeeName: payee.nickname,
    accountTitle: payee.accountTitle,
    accountTail: payee.accountTail,
    amount: draft.amount,
    currency: "PKR" as const,
    nonce: randomBytes(16).toString("base64url"),
    expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
    status,
    risk,
  };
  const intent: PaymentIntent = { ...base, readBack: readBack(base, lang) };
  await saveIntent(intent);
  if (status === "pending") await arm(intent);
  return intent;
}

/** authOptions is always present (the client schema requires it); only a pending or guardian-approved intent can use it. */
export type Prepared = { paymentIntent: PaymentIntent; authOptions: PublicKeyCredentialRequestOptionsJSON };

export async function preparePayment(draft: Draft, onCall: boolean, rp: Rp, lang: Lang = "en"): Promise<Prepared> {
  const store = getStore();
  const [usualAmount, failedAttempts, scamPhrases] = await Promise.all([
    getBank().getUsualAmount(),
    store.get<number>(FAILED_KEY),
    store.get<string[]>(SCAM_PHRASES_KEY),
  ]);
  const risk = assessRisk({
    payee: draft.payee,
    amount: draft.amount,
    usualAmount,
    onCall,
    scamPhrases: scamPhrases ?? [],
    at: new Date(),
    failedAttempts: failedAttempts ?? 0,
    helperMode: false,
  });
  const status = risk.level === "blocked" ? "rejected" : risk.requiresGuardian ? "awaiting_guardian" : "pending";
  const intent = await createIntent(draft, risk, status, lang);
  if (status === "awaiting_guardian") {
    await store.push(GUARD_QUEUE, intent.id);
    await appendEvent("guardian", "request", { holderName: ACCOUNT.holderName, paymentIntent: intent });
  }
  return { paymentIntent: intent, authOptions: await paymentAuthOptions(intent, rp) };
}

export type Failure = { ok: false; status: number; reason: string; code?: AssertionFailure };

const notLive: Record<PaymentIntent["status"], string> = {
  executed: en.payment.alreadyUsed,
  awaiting_guardian: en.payment.waitingGuardian,
  rejected: en.payment.stopped,
  expired: en.passkey.expired,
  pending: en.passkey.expired, // armed window lapsed
  approved: en.passkey.expired,
};

/**
 * Burns the intent's approval window, then checks the passkey assertion against the server-held intent.
 * `drill` is only passed by the red-team console (optionally with its own software authenticator's credential).
 */
export async function authorize(
  intentId: string,
  assertion: AuthenticationResponseJSON,
  rp: Rp,
  drill?: { credential?: StoredCredential },
): Promise<{ ok: true; intent: PaymentIntent } | Failure> {
  const store = getStore();
  const intent = await getIntent(intentId);
  if (!intent) return { ok: false, status: 404, reason: en.payment.notFound };
  if (await getBank().isFrozen()) return { ok: false, status: 423, reason: en.account.frozen };
  if (!(await store.take(liveKey(intentId)))) return { ok: false, status: 409, reason: notLive[intent.status] };
  const check = await verifyPaymentAssertion(intent, assertion, rp, drill?.credential);
  await logBank("payment.authorization", {
    intentId,
    kind: intent.kind,
    payeeId: intent.payeeId,
    amount: intent.amount,
    currency: intent.currency,
    noncePresent: Boolean(intent.nonce),
    expiresAt: intent.expiresAt,
    signatureValid: check.ok,
    result: check.ok ? "ok" : check.code,
  });
  if (check.ok) return { ok: true, intent };
  await saveIntent({ ...intent, status: check.code === "expired" ? "expired" : "rejected" });
  // Red-team drills don't count against her: three failures would block her real payments.
  if (!drill) await store.set(FAILED_KEY, await store.incr(FAILED_KEY), { ttlSeconds: FAILED_MEMORY_SECONDS });
  return { ok: false, status: 403, reason: check.reason, code: check.code };
}

export type Confirmed = { ok: true; paymentIntent: PaymentIntent; txn: Extract<BankResult, { ok: true }>["txn"]; balance: number; say: string };

export async function confirmPayment(intentId: string, assertion: AuthenticationResponseJSON, rp: Rp): Promise<Confirmed | Failure> {
  const auth = await authorize(intentId, assertion, rp);
  if (!auth.ok) return auth;
  const bank = getBank();
  const result = auth.intent.kind === "bill" ? await bank.payBill(auth.intent) : await bank.transfer(auth.intent);
  if (!result.ok) {
    await saveIntent({ ...auth.intent, status: "rejected" });
    return { ok: false, status: 422, reason: result.reason };
  }
  const executed = { ...auth.intent, status: "executed" as const };
  await saveIntent(executed);
  await getStore().del(FAILED_KEY);
  const say = en.payment.done(amountInWords(executed.amount), executed.payeeName);
  return { ok: true, paymentIntent: executed, txn: result.txn, balance: result.balance, say };
}

/** Intents waiting for the guardian, oldest first. */
export async function pendingForGuardian(): Promise<PaymentIntent[]> {
  const ids = await getStore().range<string>(GUARD_QUEUE);
  const intents = await Promise.all(ids.map(getIntent));
  return intents.filter((i): i is PaymentIntent => i?.status === "awaiting_guardian");
}

/**
 * Guardian allows (opens the 60 s approval window for the challenge the client already holds: a second hold + passkey)
 * or blocks. The Verbi client polls the guardian channel for {intentId, decision}.
 */
export async function decideForGuardian(intentId: string, decision: "allow" | "block"): Promise<{ paymentIntent: PaymentIntent } | Failure> {
  const intent = await getIntent(intentId);
  if (!intent) return { ok: false, status: 404, reason: en.payment.notFound };
  if (intent.status !== "awaiting_guardian") return { ok: false, status: 409, reason: en.guard.alreadyDecided };
  if (Date.now() > Date.parse(intent.expiresAt)) {
    await saveIntent({ ...intent, status: "expired" });
    return { ok: false, status: 409, reason: en.passkey.expired };
  }
  const decided: PaymentIntent = { ...intent, status: decision === "allow" ? "approved" : "rejected" };
  await saveIntent(decided);
  if (decision === "allow") await arm(decided);
  await appendEvent("guardian", "decision", { intentId, decision, paymentIntent: decided });
  return { paymentIntent: decided };
}
