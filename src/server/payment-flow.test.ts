// End-to-end payment flow through the real route handlers, @simplewebauthn/server and a software authenticator:
// enrol -> prepare -> passkey over the bound challenge -> confirm; tamper, replay, expiry, guardian, freeze.
// Response shapes follow src/verbi/client/schemas.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as freeze from "@/app/api/account/freeze/route";
import * as unfreeze from "@/app/api/account/unfreeze/route";
import * as summary from "@/app/api/bank/summary/route";
import * as events from "@/app/api/events/route";
import * as decision from "@/app/api/guard/decision/route";
import * as pending from "@/app/api/guard/pending/route";
import * as loginOptions from "@/app/api/passkey/login/options/route";
import * as registerOptions from "@/app/api/passkey/register/options/route";
import * as registerVerify from "@/app/api/passkey/register/verify/route";
import * as confirm from "@/app/api/payments/confirm/route";
import * as prepare from "@/app/api/payments/prepare/route";
import { BANK_KEYS, PAYEES, seed } from "@/server/bank/seed";
import { createSoftAuthenticator } from "@/server/passkey/soft-authenticator";
import { getStore } from "@/server/store/store";
import { call, get, ORIGIN, post } from "@/server/testing/http";

vi.mock("@/lib/money", () => import("@/server/testing/fakes").then((m) => m.money));
vi.mock("@/lib/names", () => import("@/server/testing/fakes").then((m) => m.names));
vi.mock("@/lib/qr/emv", () => import("@/server/testing/fakes").then((m) => m.emv));
vi.mock("@/server/guard/risk", () => import("@/server/testing/fakes").then((m) => m.risk));
vi.mock("@/server/guard/scam-rules", () => import("@/server/testing/fakes").then((m) => m.scamRules));

const rp = { rpID: "localhost", origin: ORIGIN };
let device: ReturnType<typeof createSoftAuthenticator>;

const balance = async () => (await call(summary.GET(get("/api/bank/summary")))).body.balance as number;
const prepareTransfer = (payeeId: string, amount: number, onCall = false) =>
  call(prepare.POST(post("/api/payments/prepare", { kind: "transfer", payeeId, amount, onCall })));
const confirmWith = (intentId: string, assertion: unknown) => call(confirm.POST(post("/api/payments/confirm", { intentId, assertion })));
const decide = (intentId: string, d: "allow" | "block") => call(decision.POST(post("/api/guard/decision", { intentId, decision: d })));
const channel = async (c: string) => (await call(events.GET(get(`/api/events?channel=${c}`)))).body;

beforeEach(async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  await getStore().clear();
  await seed(getStore());
  device = createSoftAuthenticator();
  const options = (await call(registerOptions.POST(post("/api/passkey/register/options")))).body;
  const enrolled = await call(registerVerify.POST(post("/api/passkey/register/verify", device.register(options.challenge, rp))));
  expect(enrolled).toEqual({ status: 200, body: { verified: true } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("payment flow", () => {
  it("happy path: Rs 5,000 to Ali Aan executes after hold + passkey", async () => {
    const { status, body } = await prepareTransfer("ali-aan", 5000);
    expect(status).toBe(200);
    expect(body.paymentIntent).toMatchObject({ payeeName: "Ali Aan", amount: 5000, currency: "PKR", status: "pending" });
    expect(body.paymentIntent.readBack).toBe("Send 5000 rupees to Ali Aan. Account name Ali Aan, ending 4 5 2 1.");
    expect(body.authOptions.allowCredentials.map((c: { id: string }) => c.id)).toEqual([device.credential.id]);

    const done = await confirmWith(body.paymentIntent.id, device.sign(body.authOptions.challenge, rp));
    expect(done.status).toBe(200);
    expect(done.body).toMatchObject({ ok: true, balance: 79_350, txn: { amount: 5000, counterparty: "Ali Aan" }, paymentIntent: { status: "executed" } });
    expect(await balance()).toBe(79_350);

    const bankEvents = await channel("bank");
    expect(bankEvents.find((e: { type: string }) => e.type === "payment.authorization").payload).toMatchObject({
      payeeId: "ali-aan",
      amount: 5000,
      noncePresent: true,
      signatureValid: true,
      audioReceived: false,
      transcriptReceived: false,
    });
    expect(bankEvents.some((e: { type: string }) => e.type === "transfer")).toBe(true);
  });

  it("warns when the account title doesn't match the name she said", async () => {
    const zahid = { id: "zahid", nickname: "Zahid", accountTitle: "MUHAMMAD ZAHID TRADERS", bank: "Sahulat Bank", accountTail: "2468", isNew: false };
    await getStore().set(BANK_KEYS.payees, [...PAYEES, zahid]); // the seed has no title mismatch: add a made-up one
    const { body } = await prepareTransfer("zahid", 1000);
    expect(body.paymentIntent.readBack).toContain("Careful: the name on this account is Muhammad Zahid Traders, not Zahid.");
  });

  it("tamper: an approval signed for Rs 5,000 can't execute a Rs 50,000 intent", async () => {
    const signed = (await prepareTransfer("ali-aan", 5000)).body;
    const other = (await prepareTransfer("ali-aan", 50_000)).body;
    const res = await confirmWith(other.paymentIntent.id, device.sign(signed.authOptions.challenge, rp));
    expect(res).toMatchObject({ status: 403, body: { ok: false, code: "wrong_payment", reason: expect.stringMatching(/different payment/) } });
    expect(await balance()).toBe(84_350);
  });

  it("replay: the same approval works once", async () => {
    const { body } = await prepareTransfer("ali-aan", 5000);
    const assertion = device.sign(body.authOptions.challenge, rp);
    expect((await confirmWith(body.paymentIntent.id, assertion)).status).toBe(200);
    const again = await confirmWith(body.paymentIntent.id, assertion);
    expect(again).toMatchObject({ status: 409, body: { ok: false, reason: expect.stringMatching(/already used/) } });
    expect(await balance()).toBe(79_350);
  });

  it("expiry: the approval window closes after 60 seconds", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { body } = await prepareTransfer("ali-aan", 5000);
    const assertion = device.sign(body.authOptions.challenge, rp);
    vi.setSystemTime(Date.now() + 61_000);
    expect(await confirmWith(body.paymentIntent.id, assertion)).toMatchObject({ status: 409, body: { reason: expect.stringMatching(/expired/) } });
  });

  it("a passkey that isn't enrolled can't approve", async () => {
    const { body } = await prepareTransfer("ali-aan", 5000);
    const res = await confirmWith(body.paymentIntent.id, createSoftAuthenticator().sign(body.authOptions.challenge, rp));
    expect(res).toMatchObject({ status: 403, body: { ok: false, code: "unknown_passkey" } });
  });

  it("pays a Kuickpay bill for exactly the amount due", async () => {
    const bill = { biller: "LESCO", consumerNumber: "04111153456789" };
    expect((await call(prepare.POST(post("/api/payments/prepare", { kind: "bill", bill, amount: 999 })))).status).toBe(409);
    const { body } = await call(prepare.POST(post("/api/payments/prepare", { kind: "bill", bill, amount: 12_847 })));
    expect(body.paymentIntent).toMatchObject({ kind: "bill", payeeId: "bill:LESCO:04111153456789", amount: 12_847, status: "pending" });
    expect((await confirmWith(body.paymentIntent.id, device.sign(body.authOptions.challenge, rp))).status).toBe(200);
    expect(await balance()).toBe(84_350 - 12_847);
    expect((await call(prepare.POST(post("/api/payments/prepare", { kind: "bill", bill, amount: 12_847 })))).body.error).toMatch(/already paid/);
  });
});

describe("Family Guard (high risk)", () => {
  const scamPayment = async () => {
    const { status, body } = await prepareTransfer("bilal-ahmed", 50_000, true);
    expect(status).toBe(200);
    return body;
  };

  it("high risk needs the guardian: the same signature only works after the guardian allows", async () => {
    const { paymentIntent, authOptions } = await scamPayment();
    expect(paymentIntent).toMatchObject({ status: "awaiting_guardian", risk: { level: "high", requiresGuardian: true } });
    const assertion = device.sign(authOptions.challenge, rp);
    expect(await confirmWith(paymentIntent.id, assertion)).toMatchObject({ status: 409, body: { reason: expect.stringMatching(/guardian/) } });

    expect((await channel("guardian")).at(-1)).toMatchObject({ type: "request", payload: { paymentIntent: { id: paymentIntent.id } } });
    expect((await call(pending.GET())).body.map((p: { id: string }) => p.id)).toEqual([paymentIntent.id]);

    const allowed = await decide(paymentIntent.id, "allow");
    expect(allowed).toMatchObject({ status: 200, body: { paymentIntent: { status: "approved", nonce: paymentIntent.nonce } } });
    expect((await channel("guardian")).at(-1)).toMatchObject({ type: "decision", payload: { intentId: paymentIntent.id, decision: "allow" } });
    expect((await call(pending.GET())).body).toEqual([]);

    expect(await confirmWith(paymentIntent.id, device.sign(authOptions.challenge, rp))).toMatchObject({ status: 200, body: { ok: true, balance: 34_350 } });
  });

  it("the guardian's wait outlives the 60 s approval window; then the user gets 60 s", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { paymentIntent, authOptions } = await scamPayment();
    vi.setSystemTime(Date.now() + 120_000);
    expect((await decide(paymentIntent.id, "allow")).status).toBe(200);
    vi.setSystemTime(Date.now() + 61_000);
    expect(await confirmWith(paymentIntent.id, device.sign(authOptions.challenge, rp))).toMatchObject({ status: 409, body: { reason: expect.stringMatching(/expired/) } });
  });

  it("a guardian answer after 5 minutes is too late", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { paymentIntent } = await scamPayment();
    vi.setSystemTime(Date.now() + 301_000);
    expect(await decide(paymentIntent.id, "allow")).toMatchObject({ status: 409, body: { error: expect.stringMatching(/expired/) } });
  });

  it("guardian block stops it for good", async () => {
    const { paymentIntent, authOptions } = await scamPayment();
    expect(await decide(paymentIntent.id, "block")).toMatchObject({ status: 200, body: { paymentIntent: { status: "rejected" } } });
    expect((await channel("guardian")).at(-1).payload).toMatchObject({ intentId: paymentIntent.id, decision: "block" });
    expect((await decide(paymentIntent.id, "allow")).status).toBe(409);
    const res = await confirmWith(paymentIntent.id, device.sign(authOptions.challenge, rp));
    expect(res).toMatchObject({ status: 409, body: { reason: expect.stringMatching(/stopped/) } });
    expect(await balance()).toBe(84_350);
  });

  it("risk 'blocked' can never be approved", async () => {
    const { body } = await prepareTransfer("ali-aan", 2_000_000);
    expect(body.paymentIntent).toMatchObject({ status: "rejected", risk: { level: "blocked" } });
    expect((await confirmWith(body.paymentIntent.id, device.sign(body.authOptions.challenge, rp))).status).toBe(409);
  });
});

describe("freeze", () => {
  it("freezing stops prepare and confirm; unfreezing needs the passkey", async () => {
    const before = (await prepareTransfer("ali-aan", 5000)).body;
    expect((await call(freeze.POST())).body).toEqual({ frozen: true });
    expect(await prepareTransfer("ali-aan", 5000)).toMatchObject({ status: 423, body: { error: expect.stringMatching(/frozen/) } });
    expect(await confirmWith(before.paymentIntent.id, device.sign(before.authOptions.challenge, rp))).toMatchObject({ status: 423 });

    // A sign-in assertion can't unfreeze: the challenge must be one issued for unfreezing.
    const login = (await call(loginOptions.POST(post("/api/passkey/login/options")))).body;
    expect((await call(unfreeze.POST(post("/api/account/unfreeze", { assertion: device.sign(login.challenge, rp) })))).status).toBe(401);
    const stranger = createSoftAuthenticator();
    const opts = (await call(unfreeze.POST(post("/api/account/unfreeze", {})))).body.authOptions;
    expect((await call(unfreeze.POST(post("/api/account/unfreeze", { assertion: stranger.sign(opts.challenge, rp) })))).status).toBe(401);

    const { authOptions } = (await call(unfreeze.POST(post("/api/account/unfreeze", {})))).body;
    expect(authOptions.userVerification).toBe("required");
    const res = await call(unfreeze.POST(post("/api/account/unfreeze", { assertion: device.sign(authOptions.challenge, rp) })));
    expect(res).toEqual({ status: 200, body: { frozen: false } });
    expect((await prepareTransfer("ali-aan", 5000)).status).toBe(200);
  });
});
