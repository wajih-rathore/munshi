// Typed client for the docs/07 API routes. createApi() talks to the server; createFixtureApi() needs no server.
import type { z } from "zod";
import type { BillInfo, PaymentIntent, Payee, QrInfo, Txn, VerbiEvent } from "@/lib/contracts";
import type { Lang } from "@/lib/i18n/lang";
import type { IntentContext, IntentResult, VisionResult } from "@/server/ai/provider";
import type { AccountSummary, TxnQuery } from "@/server/bank/adapter";
import type { ScamVerdict } from "@/server/guard/scam-rules";
import type { ConfirmResultSchema, PreparedSchema } from "./schemas";

export type { AccountSummary, IntentContext, IntentResult, ScamVerdict, TxnQuery, VisionResult };

/** Body of POST /api/payments/prepare (mirrors the route's zod schema). `lang`: the language of the read-back. */
export type PrepareBody = (
  | { kind: "transfer"; payeeId: string; amount: number; onCall?: boolean }
  | { kind: "qr"; qr: string; amount?: number; onCall?: boolean }
  | { kind: "bill"; bill: { biller: string; consumerNumber: string }; amount: number; onCall?: boolean }
) & { lang?: Lang };

export type Prepared = z.infer<typeof PreparedSchema>;
export type ConfirmResult = z.infer<typeof ConfirmResultSchema>;
export type GuardianDecision = "allow" | "block";
export type RedteamAttack = "voice" | "tamper" | "replay" | "memo" | "scamcall";

export interface VerbiApi {
  summary(): Promise<AccountSummary>;
  /** Newest first. */
  transactions(query?: TxnQuery): Promise<Txn[]>;
  payees(): Promise<Payee[]>;
  /** `lang`: the language of `say` and `clarify`. */
  intent(text: string, context?: IntentContext, lang?: Lang): Promise<IntentResult>;
  /** Whisper fallback when Web Speech is missing. Throws ApiError(501) without a Groq key. */
  stt(audio: Blob, lang?: Lang): Promise<string>;
  prepare(body: PrepareBody): Promise<Prepared>;
  /** Signs with the device passkey (challenge bound to this payment), then asks the bank to execute. */
  confirm(prepared: Prepared): Promise<ConfirmResult>;
  billInquiry(query: { consumerNumber: string } | { billText: string }): Promise<BillInfo>;
  vision(imageBase64: string, kind: "bill" | "note"): Promise<VisionResult>;
  resolveQr(payload: string): Promise<QrInfo>;
  checkScam(text: string): Promise<ScamVerdict>;
  guardPending(): Promise<PaymentIntent[]>;
  guardDecision(intentId: string, decision: GuardianDecision): Promise<void>;
  events(since: number, channel?: VerbiEvent["channel"]): Promise<VerbiEvent[]>;
  /** Demo-only live captions for the presenter console. */
  postMirror(type: string, payload: unknown): Promise<void>;
  /** Resolves when the guardian allows or blocks this payment; rejects when `signal` aborts. */
  waitForGuardian(intentId: string, signal: AbortSignal): Promise<GuardianDecision>;
  enrolPasskey(): Promise<boolean>;
  signIn(): Promise<boolean>;
  /** Stops every payment now (no passkey needed: freezing is always safe). Resolves with the new frozen flag. */
  freeze(): Promise<boolean>;
  /** Needs the passkey; rejects when the fingerprint is cancelled or not accepted. Resolves with the new frozen flag. */
  unfreeze(): Promise<boolean>;
  resetDemo(): Promise<void>;
  redteam(attack: RedteamAttack): Promise<{ blocked: boolean; reason: string }>;
}

export { ApiError, createApi } from "./http";
export { createFixtureApi } from "./fixtures";
