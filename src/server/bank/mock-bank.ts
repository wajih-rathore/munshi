// Simulated Sahulat Bank ledger over the Store: balances, payees, transfers, bills (via kuickpay.ts).
// Everything else in the demo is real; only settlement is simulated.
import { randomUUID } from "node:crypto";
import type { PaymentIntent, Payee, QrInfo, Txn } from "@/lib/contracts";
import { parseEmvQr } from "@/lib/qr/emv";
import { en } from "@/lib/i18n/en-server";
import type { Store } from "@/server/store/store";
import { logBank, type AccountSummary, type BankAdapter, type BankResult, type BillLookup, type TxnQuery } from "./adapter";
import { BILLERS, billInquiryV3, billPaymentV3, toBillInfo, type BillInquiryV3Request } from "./kuickpay";
import { BANK_KEYS, writeSeed, type Account } from "./seed";

/** Calendar day in Pakistan (the server runs in UTC). */
export const pkDay = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0;
};

/** "ALI KHAN" -> "Ali Khan": some speech voices spell out all-caps words. */
const titleCase = (title: string) => title.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

export class MockBankAdapter implements BankAdapter {
  constructor(
    private readonly store: Store,
    private readonly quiet = false, // don't log balance/history reads (see getBank)
  ) {}

  private async account(): Promise<Account> {
    const account = await this.store.get<Account>(BANK_KEYS.account);
    if (account) return account;
    await writeSeed(this.store); // empty store (cold start): seed on first use
    return (await this.store.get<Account>(BANK_KEYS.account))!;
  }

  private async txns(): Promise<Txn[]> {
    await this.account();
    return (await this.store.get<Txn[]>(BANK_KEYS.txns)) ?? [];
  }

  async getSummary(): Promise<AccountSummary> {
    const { holderName, accountTail, balance, guardianName, frozen } = await this.account();
    if (!this.quiet) await logBank("balance.inquiry", { result: "ok" });
    return { holderName, accountTail, balance, currency: "PKR", guardianName, frozen };
  }

  async listTransactions(query: TxnQuery = {}): Promise<Txn[]> {
    const now = Date.now();
    const day = query.day && pkDay(query.day === "today" ? now : now - 86_400_000);
    const payee = query.payee?.trim().toLowerCase();
    const rows = (await this.txns())
      .reverse()
      .filter((t) => !day || pkDay(Date.parse(t.ts)) === day)
      .filter((t) => !payee || t.counterparty.toLowerCase().includes(payee))
      .slice(0, query.count ?? 100);
    if (!this.quiet) await logBank("history.inquiry", { query, result: "ok" });
    return rows;
  }

  async listPayees(): Promise<Payee[]> {
    await this.account();
    return (await this.store.get<Payee[]>(BANK_KEYS.payees)) ?? [];
  }

  async getUsualAmount(): Promise<number> {
    return median((await this.txns()).filter((t) => t.direction === "out").map((t) => t.amount));
  }

  async isFrozen(): Promise<boolean> {
    return (await this.account()).frozen;
  }

  async setFrozen(frozen: boolean): Promise<void> {
    await this.store.set(BANK_KEYS.account, { ...(await this.account()), frozen });
    await logBank(frozen ? "account.freeze" : "account.unfreeze", { result: "ok" });
  }

  private async inquire(consumerNumber: string, biller: string) {
    await this.account();
    const request: BillInquiryV3Request = { consumer_number: consumerNumber, bank_mnemonic: biller, reserved: "" };
    const response = await billInquiryV3(this.store, request);
    await logBank("kuickpay.BillInquiryV3", { request, result: response.response_Code });
    return response;
  }

  async lookupBill(consumerNumber: string, biller?: string): Promise<BillLookup | null> {
    for (const mnemonic of biller ? [biller] : BILLERS.map((b) => b.mnemonic)) {
      const res = await this.inquire(consumerNumber, mnemonic);
      if (!res.bill_status) continue;
      const status = ({ U: "unpaid", P: "paid", B: "blocked" } as const)[res.bill_status];
      return { ...toBillInfo(res, mnemonic, consumerNumber), status };
    }
    return null;
  }

  async resolveQr(payload: string): Promise<QrInfo> {
    const qr = parseEmvQr(payload);
    await logBank("qr.resolve", { amount: qr.amount, result: qr.valid ? "valid" : "invalid" });
    if (!qr.valid || qr.payeeName || !qr.iban) return qr;
    // A P2P code carries only the IBAN: fetch the account title, as Raast apps do. This bank knows its seeded payees.
    const accountTail = qr.iban.slice(-4);
    const payee = (await this.listPayees()).find((p) => p.accountTail === accountTail);
    await logBank("title.fetch", { accountTail, result: payee ? "found" : "not_found" });
    return payee ? { ...qr, payeeName: titleCase(payee.accountTitle) } : qr;
  }

  // shortcut: read-modify-write on balance and history, not atomic across instances; fine for one demo user.
  private async debit(intent: PaymentIntent, counterparty: string): Promise<BankResult> {
    const account = await this.account();
    if (intent.amount > account.balance) return { ok: false, reason: en.bank.insufficient };
    const txn: Txn = { id: randomUUID(), ts: new Date().toISOString(), direction: "out", amount: intent.amount, counterparty };
    const balance = account.balance - intent.amount;
    await this.store.set(BANK_KEYS.txns, [...(await this.txns()), txn]);
    await this.store.set(BANK_KEYS.account, { ...account, balance });
    return { ok: true, txn, balance };
  }

  async transfer(intent: PaymentIntent): Promise<BankResult> {
    const result = await this.debit(intent, intent.payeeName);
    await logBank("transfer", {
      intentId: intent.id,
      kind: intent.kind,
      payeeId: intent.payeeId,
      amount: intent.amount,
      currency: intent.currency,
      result: result.ok ? "ok" : "rejected",
    });
    return result;
  }

  async payBill(intent: PaymentIntent): Promise<BankResult> {
    const [, biller = "", consumerNumber = ""] = intent.payeeId.split(":");
    const inquiry = await this.inquire(consumerNumber, biller);
    if (inquiry.response_Code !== "00") return { ok: false, reason: en.bill.cannotPay };
    const account = await this.account();
    if (intent.amount > account.balance) return { ok: false, reason: en.bank.insufficient };
    const request = {
      consumer_number: consumerNumber,
      bank_mnemonic: biller,
      tran_auth_id: inquiry.tran_auth_id ?? "",
      paid_amount: inquiry.amount_within_due_date ?? "",
      billing_month: inquiry.billing_month ?? "",
      reserved: intent.id,
    };
    // The bank pays what the biller says is due; prepare already refused a different amount.
    if (Number(request.paid_amount) !== Math.round(intent.amount * 100)) return { ok: false, reason: en.bill.cannotPay };
    const payment = await billPaymentV3(this.store, request);
    await logBank("kuickpay.BillPaymentV3", { intentId: intent.id, request, result: payment.response_Code });
    if (payment.response_Code !== "00") return { ok: false, reason: en.bill.cannotPay };
    return this.debit(intent, `${biller} bill`);
  }
}
