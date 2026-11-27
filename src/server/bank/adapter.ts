// The bank seam. MockBankAdapter now; a partner bank/wallet adapter replaces it later without touching Verbi.
// Only called after the payment checks (risk, guardian, passkey) passed. Logs structured fields only, never text or audio.
import type { BillInfo, PaymentIntent, Payee, QrInfo, Txn } from "@/lib/contracts";

export type AccountSummary = { holderName: string; accountTail: string; balance: number; currency: "PKR" };

/** Same filters as the `history` intent. */
export type TxnQuery = { count?: number; day?: "today" | "yesterday"; payee?: string };

export type BankResult = { ok: true; txn: Txn; balance: number } | { ok: false; reason: string }; // reason in plain words

export interface BankAdapter {
  getSummary(): Promise<AccountSummary>;
  /** Newest first. */
  listTransactions(query?: TxnQuery): Promise<Txn[]>;
  listPayees(): Promise<Payee[]>;
  /** Kuickpay BillInquiryV3-shaped; null when the consumer number is unknown. */
  lookupBill(consumerNumber: string): Promise<BillInfo | null>;
  /** Decodes the EMV payload (lib/qr/emv.ts) and fills in what the bank knows (e.g. account title). */
  resolveQr(payload: string): Promise<QrInfo>;
  /** kind 'transfer' | 'qr'. */
  transfer(intent: PaymentIntent): Promise<BankResult>;
  /** kind 'bill' (payeeId = "bill:<biller>:<consumerNumber>"); Kuickpay BillPaymentV3-shaped. */
  payBill(intent: PaymentIntent): Promise<BankResult>;
}

/** The active adapter (MockBankAdapter over getStore()). */
export function getBank(): BankAdapter {
  throw new Error("not implemented");
}
