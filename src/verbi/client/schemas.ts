// zod mirrors of the docs/07 contracts, used to validate every server response at the client boundary.
// `satisfies z.ZodType<T>` makes typecheck fail if a contract drifts from its schema.
import { z } from "zod";
import type { BillInfo, Intent, PaymentIntent, Payee, QrInfo, RiskAssessment, Txn, VerbiEvent } from "@/lib/contracts";
import type { IntentResult, VisionResult } from "@/server/ai/provider";
import type { AccountSummary } from "@/server/bank/adapter";
import type { ScamVerdict } from "@/server/guard/scam-rules";

export const PayeeSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  accountTitle: z.string(),
  bank: z.string(),
  accountTail: z.string(),
  isNew: z.boolean(),
}) satisfies z.ZodType<Payee>;

export const TxnSchema = z.object({
  id: z.string(),
  ts: z.string(),
  direction: z.enum(["in", "out"]),
  amount: z.number(),
  counterparty: z.string(),
  memo: z.string().optional(),
  flaggedMemo: z.boolean().optional(),
}) satisfies z.ZodType<Txn>;

export const SummarySchema = z.object({
  holderName: z.string(),
  accountTail: z.string(),
  balance: z.number(),
  currency: z.literal("PKR"),
  frozen: z.boolean().optional(), // lets a reopened Verbi know the bank still has transfers frozen
}) satisfies z.ZodType<AccountSummary>;

const RiskSchema = z.object({
  level: z.enum(["low", "medium", "high", "blocked"]),
  reasons: z.array(z.string()),
  cooldownSeconds: z.number(),
  requiresGuardian: z.boolean(),
}) satisfies z.ZodType<RiskAssessment>;

export const PaymentIntentSchema = z.object({
  id: z.string(),
  kind: z.enum(["transfer", "bill", "qr"]),
  payeeId: z.string(),
  payeeName: z.string(),
  accountTitle: z.string(),
  accountTail: z.string(),
  amount: z.number(),
  currency: z.literal("PKR"),
  nonce: z.string(),
  expiresAt: z.string(),
  status: z.enum(["pending", "awaiting_guardian", "approved", "executed", "rejected", "expired"]),
  risk: RiskSchema,
  readBack: z.string(),
}) satisfies z.ZodType<PaymentIntent>;

export const BillInfoSchema = z.object({
  biller: z.string(),
  consumerNumber: z.string(),
  month: z.string(),
  amountDue: z.number(),
  dueDate: z.string(),
  amountAfterDue: z.number().optional(),
}) satisfies z.ZodType<BillInfo>;

export const QrInfoSchema = z.object({
  kind: z.enum(["merchant", "p2p"]),
  payeeName: z.string().optional(),
  iban: z.string().optional(),
  raastId: z.string().optional(),
  amount: z.number().optional(),
  city: z.string().optional(),
  valid: z.boolean(),
  raw: z.string(),
}) satisfies z.ZodType<QrInfo>;

export const EventSchema = z.object({
  id: z.number(),
  ts: z.string(),
  channel: z.enum(["mirror", "guardian", "bank", "redteam"]),
  type: z.string(),
  payload: z.unknown(),
}) satisfies z.ZodType<VerbiEvent>;

// AI output is untrusted: missing send_money fields become ''/0 so the dialogue asks for them instead of guessing.
const IntentSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("balance") }),
  z.object({
    type: z.literal("history"),
    count: z.number().int().min(1).max(100).optional(),
    day: z.enum(["today", "yesterday"]).optional(),
    payee: z.string().max(100).optional(),
  }),
  z.object({
    type: z.literal("send_money"),
    payee: z.string().max(100).default(""),
    amount: z.number().nonnegative().default(0),
  }),
  z.object({ type: z.literal("pay_bill") }),
  z.object({ type: z.literal("scan"), mode: z.enum(["bill", "note", "qr"]) }),
  z.object({ type: z.literal("check_message"), text: z.string().max(2000).optional() }),
  z.object({ type: z.literal("freeze") }),
  z.object({ type: z.literal("repeat") }),
  z.object({ type: z.literal("cancel") }),
  z.object({ type: z.literal("help") }),
  z.object({ type: z.literal("unknown"), reason: z.string().optional() }),
]) satisfies z.ZodType<Intent>;

export const IntentResultSchema = z.object({
  intent: IntentSchema,
  say: z.string().optional(),
  clarify: z.string().optional(),
}) satisfies z.ZodType<IntentResult>;

export const VisionResultSchema = z.union([
  BillInfoSchema,
  z.object({ note: z.union([10, 20, 50, 100, 500, 1000, 5000].map((n) => z.literal(n))) }),
]) as z.ZodType<VisionResult>;

export const ScamVerdictSchema = z.object({
  verdict: z.enum(["scam", "suspicious", "ok"]),
  reasons: z.array(z.string()),
  say: z.string(),
}) satisfies z.ZodType<ScamVerdict>;

// Passkey request options: only shape-checked here; @simplewebauthn/browser does the real work.
export const AuthOptionsSchema = z.looseObject({ challenge: z.string() });

export const PreparedSchema = z.object({ paymentIntent: PaymentIntentSchema, authOptions: AuthOptionsSchema });

// Not fixed by docs/07: accept {ok, reason?, txn?}. Rejections may also come as a non-2xx with {reason}.
export const ConfirmResultSchema = z.object({ ok: z.boolean(), reason: z.string().optional(), txn: TxnSchema.optional() });

// Guardian decisions are read from the guardian event channel; the event type name is the server's choice.
export const GuardianDecisionSchema = z.object({ intentId: z.string(), decision: z.enum(["allow", "block"]) });

export const RedteamResultSchema = z.object({ blocked: z.boolean(), reason: z.string() });
