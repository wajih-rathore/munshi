// Every route response parses with the zod schemas the Verbi client validates (src/verbi/client/schemas.ts).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import * as payees from "@/app/api/bank/payees/route";
import * as summary from "@/app/api/bank/summary/route";
import * as transactions from "@/app/api/bank/transactions/route";
import * as inquiry from "@/app/api/bills/inquiry/route";
import * as events from "@/app/api/events/route";
import * as decision from "@/app/api/guard/decision/route";
import * as pending from "@/app/api/guard/pending/route";
import * as intent from "@/app/api/intent/route";
import * as registerOptions from "@/app/api/passkey/register/options/route";
import * as registerVerify from "@/app/api/passkey/register/verify/route";
import * as confirm from "@/app/api/payments/confirm/route";
import * as prepare from "@/app/api/payments/prepare/route";
import * as qr from "@/app/api/qr/resolve/route";
import * as redteam from "@/app/api/redteam/[attack]/route";
import * as scam from "@/app/api/scam/check/route";
import * as vision from "@/app/api/vision/route";
import { seed } from "@/server/bank/seed";
import { createSoftAuthenticator } from "@/server/passkey/soft-authenticator";
import { getStore } from "@/server/store/store";
import { createApi } from "@/verbi/client";
import { call, get, ORIGIN, post } from "@/server/testing/http";
import {
  BillInfoSchema,
  ConfirmResultSchema,
  EventSchema,
  GuardianDecisionSchema,
  IntentResultSchema,
  PayeeSchema,
  PaymentIntentSchema,
  PreparedSchema,
  QrInfoSchema,
  RedteamResultSchema,
  ScamVerdictSchema,
  SummarySchema,
  TxnSchema,
  VisionResultSchema,
} from "@/verbi/client/schemas";

vi.mock("@/lib/money", () => import("@/server/testing/fakes").then((m) => m.money));
vi.mock("@/lib/names", () => import("@/server/testing/fakes").then((m) => m.names));
vi.mock("@/lib/qr/emv", () => import("@/server/testing/fakes").then((m) => m.emv));
vi.mock("@/server/guard/risk", () => import("@/server/testing/fakes").then((m) => m.risk));
vi.mock("@/server/guard/scam-rules", () => import("@/server/testing/fakes").then((m) => m.scamRules));

const ok = async <T,>(schema: z.ZodType<T>, res: Promise<Response> | Response) => {
  const { status, body } = await call(res);
  expect(status).toBeLessThan(300);
  return schema.parse(body);
};

beforeEach(async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  await getStore().clear();
  await seed(getStore());
});

describe("client contract", () => {
  it("bank, intent, bills, vision, QR, scam and red-team responses", async () => {
    await ok(SummarySchema, summary.GET(get("/api/bank/summary")));
    await ok(z.array(TxnSchema), transactions.GET(get("/api/bank/transactions?count=3")));
    await ok(z.array(PayeeSchema), payees.GET());
    await ok(IntentResultSchema, intent.POST(post("/api/intent", { text: "send 5000 to ali", context: { onCall: false } })));
    await ok(BillInfoSchema, inquiry.POST(post("/api/bills/inquiry", { consumerNumber: "04111153456789" })));
    await ok(VisionResultSchema, vision.POST(post("/api/vision", { imageBase64: "AAAA", kind: "bill", name: "A_english.png" })));
    await ok(QrInfoSchema, qr.POST(post("/api/qr/resolve", { payload: "000201" })));
    await ok(ScamVerdictSchema, scam.POST(post("/api/scam/check", { text: "urgent prize" })));
    const ctx = { params: Promise.resolve({ attack: "memo" }) } as RouteContext<"/api/redteam/[attack]">;
    await ok(RedteamResultSchema, redteam.POST(post("/api/redteam/memo"), ctx));
    await ok(z.array(EventSchema), events.GET(get("/api/events?since=0")));
  });

  it("payments: prepare (every risk level), confirm success and failure, guardian pending and decision event", async () => {
    const rp = { rpID: "localhost", origin: ORIGIN };
    const device = createSoftAuthenticator();
    const options = (await call(registerOptions.POST(post("/api/passkey/register/options")))).body;
    await call(registerVerify.POST(post("/api/passkey/register/verify", device.register(options.challenge, rp))));
    const prep = (payeeId: string, amount: number) => ok(PreparedSchema, prepare.POST(post("/api/payments/prepare", { kind: "transfer", payeeId, amount })));

    const low = await prep("ali-khan", 5000);
    const assertion = device.sign(low.authOptions.challenge, rp);
    const send = () => call(confirm.POST(post("/api/payments/confirm", { intentId: low.paymentIntent.id, assertion })));
    expect(ConfirmResultSchema.parse((await send()).body)).toMatchObject({ ok: true, txn: { amount: 5000 } });
    const replay = await send();
    expect(ConfirmResultSchema.parse(replay.body)).toMatchObject({ ok: false, reason: expect.any(String) });

    await prep("ali-khan", 2_000_000); // blocked
    const high = await prep("bilal-ahmed", 50_000);
    await ok(z.array(PaymentIntentSchema), pending.GET());
    await call(decision.POST(post("/api/guard/decision", { intentId: high.paymentIntent.id, decision: "allow" })));
    const last = (await ok(z.array(EventSchema), events.GET(get("/api/events?channel=guardian")))).at(-1)!;
    expect(GuardianDecisionSchema.parse(last.payload)).toEqual({ intentId: high.paymentIntent.id, decision: "allow" });
  });

  it("the client's guardian wait resolves from the real event route, skipping other intents and the request event", async () => {
    const prep = (payeeId: string) =>
      ok(PreparedSchema, prepare.POST(post("/api/payments/prepare", { kind: "transfer", payeeId, amount: 50_000, onCall: true })));
    const [other, mine] = [await prep("bilal-ahmed"), await prep("bilal-ahmed")];
    const api = createApi("/api", async (input, init) => {
      const url = new URL(String(input), ORIGIN);
      if (url.pathname !== "/api/events") throw new Error(`unexpected ${url.pathname}`);
      return events.GET(new Request(url, init));
    });
    const waiting = api.waitForGuardian(mine.paymentIntent.id, new AbortController().signal);
    await call(decision.POST(post("/api/guard/decision", { intentId: other.paymentIntent.id, decision: "allow" })));
    await call(decision.POST(post("/api/guard/decision", { intentId: mine.paymentIntent.id, decision: "block" })));
    await expect(waiting).resolves.toBe("block");
  });
});
