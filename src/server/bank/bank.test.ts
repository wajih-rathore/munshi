import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentIntent } from "@/lib/contracts";
import { listEvents } from "@/server/events";
import { CREDENTIALS_KEY } from "@/server/passkey/webauthn";
import { getStore } from "@/server/store/store";
import { getBank } from "./adapter";
import { pkDay } from "./mock-bank";
import { INJECTED_MEMO, seed } from "./seed";

vi.mock("@/lib/qr/emv", () => import("@/server/testing/fakes").then((m) => m.emv));

const intent = (over: Partial<PaymentIntent>): PaymentIntent => ({
  id: "i1",
  kind: "transfer",
  payeeId: "ali-khan",
  payeeName: "Ali Khan",
  accountTitle: "ALI KHAN",
  accountTail: "4521",
  amount: 5000,
  currency: "PKR",
  nonce: "n",
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  status: "approved",
  risk: { level: "low", reasons: [], cooldownSeconds: 0, requiresGuardian: false },
  readBack: "",
  ...over,
});

const BANK_FIELDS = new Set([
  "intentId",
  "kind",
  "payeeId",
  "amount",
  "currency",
  "noncePresent",
  "expiresAt",
  "signatureValid",
  "result",
  "query",
  "accountTail",
  "request",
  "audioReceived",
  "transcriptReceived",
]);

beforeEach(() => seed(getStore()));

describe("seeded account", () => {
  it("is Nasreen Akhtar with Rs 84,350 and guardian Hamza Akhtar", async () => {
    expect(await getBank().getSummary()).toEqual({
      holderName: "Nasreen Akhtar",
      accountTail: "6021",
      balance: 84_350,
      currency: "PKR",
      guardianName: "Hamza Akhtar",
      frozen: false,
    });
  });

  it("has the demo payees, including the title mismatch and the new scam payee", async () => {
    const payees = await getBank().listPayees();
    expect(payees.map((p) => p.nickname)).toEqual(["Ali Khan", "Ali Raza", "Bilal", "Madina General Store", "Bilal Ahmed"]);
    expect(payees.find((p) => p.nickname === "Bilal")?.accountTitle).toBe("MUHAMMAD BILAL TRADERS");
    expect(payees.find((p) => p.nickname === "Bilal Ahmed")).toMatchObject({ accountTitle: "BILAL AHMED", accountTail: "9032", isNew: true });
  });

  it("has ~3 weeks of history, newest first, with the injected memo flagged", async () => {
    const txns = await getBank().listTransactions();
    expect(txns.length).toBeGreaterThan(10);
    const ages = txns.map((t) => (Date.now() - Date.parse(t.ts)) / 86_400_000);
    expect(ages).toEqual([...ages].sort((a, b) => a - b));
    expect(Math.max(...ages)).toBeGreaterThan(20);
    expect(txns.find((t) => t.memo === INJECTED_MEMO)?.flaggedMemo).toBe(true);
    expect(txns.some((t) => t.direction === "in" && t.memo === "Salary")).toBe(true);
    expect(Math.max(...txns.filter((t) => t.direction === "out").map((t) => t.amount))).toBe(45_000);
  });

  it("filters by day, payee and count", async () => {
    const bank = getBank();
    const today = await bank.listTransactions({ day: "today" });
    expect(today.length).toBeGreaterThan(0);
    expect(today.every((t) => pkDay(Date.parse(t.ts)) === pkDay(Date.now()))).toBe(true);
    expect((await bank.listTransactions({ payee: "ali" })).map((t) => t.counterparty).sort()).toEqual(["Ali Khan", "Ali Raza"]);
    expect(await bank.listTransactions({ count: 2 })).toHaveLength(2);
  });

  it("usual amount is the median outgoing payment, so one large payment doesn't skew it", async () => {
    expect(await getBank().getUsualAmount()).toBeLessThan(5_000);
  });
});

describe("transfers", () => {
  it("debits the balance and records the payment", async () => {
    const bank = getBank();
    const result = await bank.transfer(intent({}));
    expect(result).toMatchObject({ ok: true, balance: 79_350, txn: { direction: "out", amount: 5000, counterparty: "Ali Khan" } });
    expect((await bank.listTransactions({ count: 1 }))[0].amount).toBe(5000);
  });

  it("refuses more than the balance, in plain words", async () => {
    const bank = getBank();
    expect(await bank.transfer(intent({ amount: 100_000 }))).toEqual({ ok: false, reason: expect.stringMatching(/enough money/) });
    expect((await bank.getSummary()).balance).toBe(84_350);
  });
});

describe("Kuickpay bills", () => {
  const billIntent = intent({ kind: "bill", payeeId: "bill:LESCO:04111153456789", payeeName: "LESCO", amount: 12_847 });

  it("BillInquiryV3 maps paisa, yyyyMMdd and MMYY into BillInfo", async () => {
    expect(await getBank().lookupBill("04111153456789")).toEqual({
      biller: "LESCO",
      consumerNumber: "04111153456789",
      month: "2026-11",
      amountDue: 12_847,
      dueDate: "2026-12-18",
      amountAfterDue: 13_489,
      status: "unpaid",
    });
    expect(await getBank().lookupBill("99999999")).toBeNull();
  });

  it("BillPaymentV3 pays once, then the bill reads as paid", async () => {
    const bank = getBank();
    expect(await bank.payBill(billIntent)).toMatchObject({ ok: true, balance: 84_350 - 12_847 });
    expect(await bank.payBill({ ...billIntent, id: "i2" })).toEqual({ ok: false, reason: expect.any(String) });
    expect((await bank.lookupBill("04111153456789"))?.status).toBe("paid");
  });

  it("refuses an amount that isn't what the biller says is due", async () => {
    expect(await getBank().payBill({ ...billIntent, amount: 1 })).toMatchObject({ ok: false });
    expect((await getBank().getSummary()).balance).toBe(84_350);
  });

  it("logs the documented request fields to the bank channel", async () => {
    await getBank().payBill(billIntent);
    const events = await listEvents(0, "bank");
    const payment = events.find((e) => e.type === "kuickpay.BillPaymentV3")?.payload as { request: Record<string, string>; result: string };
    expect(payment.result).toBe("00");
    expect(payment.request).toMatchObject({
      consumer_number: "04111153456789",
      bank_mnemonic: "LESCO",
      tran_auth_id: "698241",
      paid_amount: "1284700",
      billing_month: "1126",
    });
  });
});

describe("what the bank received", () => {
  it("every bank event carries only structured fields: no text, no audio, no transcript", async () => {
    const bank = getBank();
    await bank.getSummary();
    await bank.listTransactions({ payee: "ali" });
    await bank.transfer(intent({}));
    await bank.lookupBill("04111153456789");
    await bank.resolveQr("000201...");
    const events = await listEvents(0, "bank");
    expect(events.length).toBeGreaterThanOrEqual(5);
    for (const e of events) {
      const payload = e.payload as Record<string, unknown>;
      expect(Object.keys(payload).filter((k) => !BANK_FIELDS.has(k))).toEqual([]);
      expect(payload).toMatchObject({ audioReceived: false, transcriptReceived: false });
    }
  });
});

describe("demo reset", () => {
  it("restores the seed but keeps the enrolled passkey and the event counter", async () => {
    const store = getStore();
    await getBank().transfer(intent({}));
    await store.set(CREDENTIALS_KEY, { c1: { id: "c1", publicKey: "x", counter: 0 } });
    const lastId = (await listEvents(0)).at(-1)!.id;
    await seed(store);
    expect((await getBank().getSummary()).balance).toBe(84_350);
    expect(await store.get(CREDENTIALS_KEY)).toEqual({ c1: { id: "c1", publicKey: "x", counter: 0 } });
    expect((await listEvents(0)).every((e) => e.id > lastId)).toBe(true);
  });
});
