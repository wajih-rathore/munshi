// Kuickpay Bill Initiator API shapes (GetBillers -> BillInquiryV3 -> BillPaymentV3), mocked over the Store with canned bills.
// Pitch: "Kuickpay-ready"; the real sandbox needs business credentials, so only the transport changes later.
// Field names and codes from https://developers.kuickpay.com/docs/bill-initiators (read 2026-11-27): POST /api/BillInquiryV3 and
// /api/BillPaymentV3 with X-API-KEY + IN-ID headers; amounts are strings in paisa; due_date yyyyMMdd; billing_month MMYY.
// Unverified: the BillPaymentV3 response body beyond response_Code (the docs list only codes); tran_auth_id/receipt_id are our guess.
import type { BillInfo } from "@/lib/contracts";
import type { Store } from "@/server/store/store";
import { BANK_KEYS, type BillRecord } from "./seed";

/** GetBillers, trimmed to the demo biller. */
export const BILLERS = [{ mnemonic: "LESCO", name: "Lahore Electric Supply Company", category: "Utilities" }] as const;

/** 00 ok, 01 not found, 02 blocked, 03 unknown/duplicate, 04 invalid data, 05 server error, 06 already paid. */
export type KuickpayCode = "00" | "01" | "02" | "03" | "04" | "05" | "06";

export type BillInquiryV3Request = { BillerID?: string; consumer_number: string; bank_mnemonic: string; reserved?: string };
export type BillInquiryV3Response = {
  response_Code: KuickpayCode;
  response_description: string;
  consumer_name?: string;
  bill_status?: "U" | "P" | "B";
  due_date?: string;
  amount_within_due_date?: string;
  amount_after_due_date?: string;
  billing_month?: string;
  tran_auth_id?: string;
};
export type BillPaymentV3Request = {
  BillerID?: string;
  consumer_number: string;
  bank_mnemonic: string;
  tran_auth_id: string;
  paid_amount: string;
  billing_month: string;
  reserved?: string;
};
export type BillPaymentV3Response = { response_Code: KuickpayCode; response_description: string; tran_auth_id?: string; receipt_id?: string };

export const toPaisa = (pkr: number) => String(Math.round(pkr * 100));
const fromPaisa = (paisa: string) => Number(paisa) / 100;

async function loadBills(store: Store) {
  return (await store.get<Record<string, BillRecord>>(BANK_KEYS.bills)) ?? {};
}

/** Mock of the Kuickpay BillInquiryV3 endpoint. */
export async function billInquiryV3(store: Store, req: BillInquiryV3Request): Promise<BillInquiryV3Response> {
  const bill = (await loadBills(store))[req.consumer_number];
  if (!bill || bill.mnemonic !== req.bank_mnemonic) return { response_Code: "01", response_description: "Consumer number not found" };
  const code: KuickpayCode = bill.status === "P" ? "06" : bill.status === "B" ? "02" : "00";
  return {
    response_Code: code,
    response_description: { "00": "Bill found", "02": "Consumer blocked", "06": "Bill already paid" }[code as "00" | "02" | "06"],
    consumer_name: bill.consumerName,
    bill_status: bill.status,
    due_date: bill.dueDate,
    amount_within_due_date: toPaisa(bill.amountWithinDue),
    amount_after_due_date: toPaisa(bill.amountAfterDue),
    billing_month: bill.billingMonth,
    tran_auth_id: bill.tranAuthId,
  };
}

/** Mock of the Kuickpay BillPaymentV3 endpoint. paid_amount must equal amount_within_due_date (per the docs). */
export async function billPaymentV3(store: Store, req: BillPaymentV3Request): Promise<BillPaymentV3Response> {
  const bills = await loadBills(store);
  const bill = bills[req.consumer_number];
  if (!bill || bill.mnemonic !== req.bank_mnemonic) return { response_Code: "01", response_description: "Consumer not found" };
  if (bill.status === "P") return { response_Code: "06", response_description: "Bill already paid" };
  if (bill.status === "B") return { response_Code: "02", response_description: "Consumer blocked" };
  if (req.tran_auth_id !== bill.tranAuthId || req.billing_month !== bill.billingMonth)
    return { response_Code: "03", response_description: "Duplicate or unknown transaction" };
  if (req.paid_amount !== toPaisa(bill.amountWithinDue)) return { response_Code: "04", response_description: "Invalid data" };
  // shortcut: read-modify-write, not atomic across instances; fine for one demo user.
  await store.set(BANK_KEYS.bills, { ...bills, [bill.consumerNumber]: { ...bill, status: "P" } });
  return {
    response_Code: "00",
    response_description: "Payment processed successfully",
    tran_auth_id: req.tran_auth_id,
    receipt_id: `KP${Date.now()}`,
  };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Inquiry response -> BillInfo ("1126" -> "November 2026", "20261218" -> "2026-12-18", paisa -> PKR). */
export function toBillInfo(res: BillInquiryV3Response, mnemonic: string, consumerNumber: string): BillInfo {
  const month = res.billing_month ?? "";
  const due = res.due_date ?? "";
  return {
    biller: mnemonic,
    consumerNumber,
    month: `${MONTHS[Number(month.slice(0, 2)) - 1] ?? month} 20${month.slice(2)}`,
    amountDue: fromPaisa(res.amount_within_due_date ?? "0"),
    dueDate: `${due.slice(0, 4)}-${due.slice(4, 6)}-${due.slice(6, 8)}`,
    amountAfterDue: res.amount_after_due_date ? fromPaisa(res.amount_after_due_date) : undefined,
  };
}
