// End-to-end payment flow through the real route handlers, @simplewebauthn/server and a software authenticator:
// enrol -> prepare -> passkey over the bound challenge -> confirm; tamper, replay, expiry, guardian approval and block.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as confirm from "@/app/api/payments/confirm/route";
import * as prepare from "@/app/api/payments/prepare/route";
import * as decision from "@/app/api/guard/decision/route";
import * as pending from "@/app/api/guard/pending/route";
import * as registerOptions from "@/app/api/passkey/register/options/route";
import * as registerVerify from "@/app/api/passkey/register/verify/route";
import * as summary from "@/app/api/bank/summary/route";
import * as events from "@/app/api/events/route";
import { seed } from "@/server/bank/seed";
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

const balance = async () => (await call(summary.GET())).body.balance as number;
const prepareTransfer = (payeeId: string, amount: number, onCall = false) =>
  call(prepare.POST(post("/api/payments/prepare", { kind: "transfer", payeeId, amount, onCall })));
const confirmWith = (intentId: string, assertion: unknown) => call(confirm.POST(post("/api/payments/confirm", { intentId, assertion })));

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
  it("happy path: Rs 5,000 to Ali Khan executes after hold + passkey", async () => {
    const { status, body } = await prepareTransfer("ali-khan", 5000);
    expect(status).toBe(200);
    expect(body.paymentIntent).toMatchObject({ payeeName: "Ali Khan", amount: 5000, currency: "PKR", status: "pending" });
    expect(body.paymentIntent.readBack).toMatch(/^Send 5000 rupees to Ali Khan\. Account name ALI KHAN, ending 4 5 2 1\..*Hold the screen to confirm\.$/);
    expect(body.authOptions.allowCredentials.map((c: { id: string }) => c.id)).toEqual([device.credential.id]);

    const done = await confirmWith(body.paymentIntent.id, device.sign(body.authOptions.challenge, rp));
    expect(done.status).toBe(200);
    expect(done.body).toMatchObject({ ok: true, balance: 79_350, paymentIntent: { status: "executed" }, say: "Done. 5000 rupees sent to Ali Khan." });
    expect(await balance()).toBe(79_350);

    const bankEvents = (await call(events.GET(get("/api/events?channel=bank")))).body.events;
    expect(bankEvents.find((e: { type: string }) => e.type === "payment.authorization").payload).toMatchObject({
      payeeId: "ali-khan",
      amount: 5000,
      noncePresent: true,
      signatureValid: true,
      audioReceived: false,
      transcriptReceived: false,
    });
    expect(bankEvents.some((e: { type: string }) => e.type === "transfer")).toBe(true);
  });

  it("warns when the account title doesn't match the name she said", async () => {
    const { body } = await prepareTransfer("bilal", 1000);
    expect(body.paymentIntent.readBack).toContain("Careful: the name on this account is MUHAMMAD BILAL TRADERS, not Bilal.");
  });

  it("tamper: an approval signed for Rs 5,000 can't execute a Rs 50,000 intent", async () => {
    const signed = (await prepareTransfer("ali-khan", 5000)).body;
    const other = (await prepareTransfer("ali-khan", 50_000)).body;
    const res = await confirmWith(other.paymentIntent.id, device.sign(signed.authOptions.challenge, rp));
    expect(res).toMatchObject({ status: 403, body: { code: "wrong_payment", error: expect.stringMatching(/different payment/) } });
    expect(await balance()).toBe(84_350);
  });

  it("replay: the same approval works once", async () => {
    const { body } = await prepareTransfer("ali-khan", 5000);
    const assertion = device.sign(body.authOptions.challenge, rp);
    expect((await confirmWith(body.paymentIntent.id, assertion)).status).toBe(200);
    const again = await confirmWith(body.paymentIntent.id, assertion);
    expect(again).toMatchObject({ status: 409, body: { error: expect.stringMatching(/already used/) } });
    expect(await balance()).toBe(79_350);
  });

  it("expiry: the approval window closes after 60 seconds", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { body } = await prepareTransfer("ali-khan", 5000);
    const assertion = device.sign(body.authOptions.challenge, rp);
    vi.setSystemTime(Date.now() + 61_000);
    expect(await confirmWith(body.paymentIntent.id, assertion)).toMatchObject({ status: 409, body: { error: expect.stringMatching(/expired/) } });
  });

  it("a passkey that isn't enrolled can't approve", async () => {
    const { body } = await prepareTransfer("ali-khan", 5000);
    const res = await confirmWith(body.paymentIntent.id, createSoftAuthenticator().sign(body.authOptions.challenge, rp));
    expect(res).toMatchObject({ status: 403, body: { code: "unknown_passkey" } });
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

  it("high risk needs the guardian: no approval options until the guardian allows", async () => {
    const { paymentIntent, authOptions } = await scamPayment();
    expect(paymentIntent).toMatchObject({ status: "awaiting_guardian", risk: { level: "high", requiresGuardian: true } });
    expect(paymentIntent.readBack).toContain("I've asked Hamza Akhtar to check this payment.");
    expect(authOptions).toBeNull();

    // Even a valid signature over this exact payment is refused while the guardian hasn't decided.
    const early = device.sign(Buffer.from(JSON.stringify(paymentIntent)).toString("base64url"), rp);
    expect(await confirmWith(paymentIntent.id, early)).toMatchObject({ status: 409, body: { error: expect.stringMatching(/guardian/) } });

    const guardianEvents = (await call(events.GET(get("/api/events?channel=guardian")))).body.events;
    expect(guardianEvents.at(-1)).toMatchObject({ type: "request", payload: { paymentIntent: { id: paymentIntent.id } } });
    expect((await call(pending.GET())).body.pending.map((p: { id: string }) => p.id)).toEqual([paymentIntent.id]);

    const allowed = await call(decision.POST(post("/api/guard/decision", { intentId: paymentIntent.id, decision: "allow" })));
    expect(allowed.status).toBe(200);
    expect(allowed.body.paymentIntent).toMatchObject({ status: "approved" });
    expect(allowed.body.paymentIntent.nonce).not.toBe(paymentIntent.nonce); // fresh window, second hold
    expect(allowed.body.paymentIntent.readBack).toContain("Hamza Akhtar approved this payment.");
    expect((await call(pending.GET())).body.pending).toEqual([]);

    const done = await confirmWith(paymentIntent.id, device.sign(allowed.body.authOptions.challenge, rp));
    expect(done).toMatchObject({ status: 200, body: { ok: true, balance: 34_350 } });
  });

  it("guardian block stops it for good", async () => {
    const { paymentIntent } = await scamPayment();
    const blocked = await call(decision.POST(post("/api/guard/decision", { intentId: paymentIntent.id, decision: "block" })));
    expect(blocked).toMatchObject({ status: 200, body: { paymentIntent: { status: "rejected" }, authOptions: null } });
    expect(await call(decision.POST(post("/api/guard/decision", { intentId: paymentIntent.id, decision: "allow" })))).toMatchObject({
      status: 409,
    });
    expect(await confirmWith(paymentIntent.id, device.sign("x", rp))).toMatchObject({ status: 409, body: { error: expect.stringMatching(/stopped/) } });
    expect(await balance()).toBe(84_350);
  });

  it("risk 'blocked' never gets approval options", async () => {
    const { body } = await prepareTransfer("ali-khan", 2_000_000);
    expect(body).toMatchObject({ paymentIntent: { status: "rejected" }, authOptions: null });
    expect(body.paymentIntent.readBack).toContain("I've stopped this payment");
  });
});
