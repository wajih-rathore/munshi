// The bank seam. MockBankAdapter now; a partner bank/wallet adapter replaces it later without touching Verbi.
// Only called after the payment checks (risk, guardian, passkey) passed. Logs structured fields only, never text or audio.
import type { BillInfo, PaymentIntent, Payee, QrInfo, Txn } from "@/lib/contracts";
import { appendEvent } from "@/server/events";
import { getStore } from "@/server/store/store";
import { MockBankAdapter } from "./mock-bank";

export type AccountSummary = { holderName: string; accountTail: string; balance: number; currency: "PKR"; guardianName?: string; frozen?: boolean };

/** Same filters as the `history` intent. */
export type TxnQuery = { count?: number; day?: "today" | "yesterday"; payee?: string };

export type BankResult = { ok: true; txn: Txn; balance: number } | { ok: false; reason: string }; // reason in plain words

/** BillInfo plus the biller's status, so callers can refuse paid or blocked bills. */
export type BillLookup = BillInfo & { status: "unpaid" | "paid" | "blocked" };

export interface BankAdapter {
  getSummary(): Promise<AccountSummary>;
  /** Newest first. */
  listTransactions(query?: TxnQuery): Promise<Txn[]>;
  listPayees(): Promise<Payee[]>;
  /** Typical outgoing amount (risk input). */
  getUsualAmount(): Promise<number>;
  /** Frozen accounts refuse payments until unfrozen with the passkey. */
  isFrozen(): Promise<boolean>;
  setFrozen(frozen: boolean): Promise<void>;
  /** Kuickpay BillInquiryV3-shaped; tries every biller when none is given; null when the consumer number is unknown. */
  lookupBill(consumerNumber: string, biller?: string): Promise<BillLookup | null>;
  /** Decodes the EMV payload (lib/qr/emv.ts) and fills in what the bank knows (e.g. account title). */
  resolveQr(payload: string): Promise<QrInfo>;
  /** kind 'transfer' | 'qr'. */
  transfer(intent: PaymentIntent): Promise<BankResult>;
  /** kind 'bill' (payeeId = "bill:<biller>:<consumerNumber>"); Kuickpay BillPaymentV3-shaped. */
  payBill(intent: PaymentIntent): Promise<BankResult>;
}

/** Only these structured fields may reach the "what the bank received" panel. Never free text, audio or transcripts. */
export type BankFields = {
  intentId?: string;
  kind?: PaymentIntent["kind"];
  payeeId?: string;
  amount?: number;
  currency?: "PKR";
  noncePresent?: boolean;
  expiresAt?: string;
  signatureValid?: boolean;
  result?: string;
  query?: TxnQuery;
  accountTail?: string; // last 4 digits only, never a full IBAN
  request?: Record<string, string>; // a Kuickpay request body (ids, codes and amounts only)
};

export function logBank(type: string, fields: BankFields) {
  return appendEvent("bank", type, { ...fields, audioReceived: false, transcriptReceived: false });
}

/** Requests from the Verbi client carry this header (src/verbi/client/http.ts). */
export const VERBI_CLIENT_HEADER = "x-verbi-client";

/**
 * The active adapter (MockBankAdapter over getStore()). `quiet` skips logging balance and history reads, so the host
 * app's page loads don't fill the console's "what the bank received" panel.
 */
export function getBank({ quiet = false }: { quiet?: boolean } = {}): BankAdapter {
  return new MockBankAdapter(getStore(), quiet);
}

/** Balance and history reads are logged only for the Verbi client; the host app and the console read quietly. */
export const quietUnlessVerbi = (req: Request) => ({ quiet: req.headers.get(VERBI_CLIENT_HEADER) !== "1" });
