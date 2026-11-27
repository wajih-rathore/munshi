import { describe, expect, it, vi } from "vitest";
import { enDialogue as t } from "@/lib/i18n/en-dialogue";
import { ApiError, createApi, createFixtureApi } from "./index";

vi.mock("@simplewebauthn/browser", () => ({
  startAuthentication: vi.fn(async () => ({ id: "a", rawId: "a", type: "public-key", response: {} })),
  startRegistration: vi.fn(),
}));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fetchOnce = (...responses: Response[]) => {
  const f = vi.fn<typeof fetch>();
  responses.forEach((r) => f.mockResolvedValueOnce(r));
  return f;
};

describe("http client", () => {
  it("validates responses and builds query strings", async () => {
    const f = fetchOnce(json([{ id: "t", ts: "x", direction: "out", amount: 5, counterparty: "A" }]));
    const txns = await createApi("/api", f).transactions({ count: 3, day: "today" });
    expect(txns).toHaveLength(1);
    expect(f.mock.calls[0][0]).toBe("/api/bank/transactions?count=3&day=today");
  });

  it("marks every request as Verbi's, so the bank log can tell it from the host app's", async () => {
    const f = fetchOnce(json({ holderName: "N", accountTail: "1", balance: 1, currency: "PKR" }), json({ verdict: "ok", reasons: [], say: "" }));
    await createApi("/api", f).summary();
    await createApi("/api", f).checkScam("hello");
    for (const [, init] of f.mock.calls) expect(init?.headers).toMatchObject({ "x-verbi-client": "1" });
  });

  it("stt posts the audio with the language, for Whisper", async () => {
    const f = fetchOnce(json({ text: "علی کو پانچ ہزار بھیج دو" }));
    expect(await createApi("/api", f).stt(new Blob(["x"], { type: "audio/webm" }), "ur")).toBe("علی کو پانچ ہزار بھیج دو");
    expect(f.mock.calls[0][0]).toBe("/api/stt?lang=ur");
  });

  it("rejects a response that does not match the contract", async () => {
    await expect(createApi("/api", fetchOnce(json({ balance: "lots" }))).summary()).rejects.toThrow();
  });

  it("turns non-2xx answers into ApiError with the server's reason", async () => {
    const err = await createApi("/api", fetchOnce(json({ error: "not implemented" }, 501))).payees().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 501, message: "not implemented" });
  });

  it("confirm: signs, posts, and maps a plain rejection to ok:false", async () => {
    const f = fetchOnce(json({ reason: "The amount was changed after you signed." }, 403));
    const prepared = { paymentIntent: { id: "pi-1" }, authOptions: { challenge: "c" } } as never;
    expect(await createApi("/api", f).confirm(prepared)).toEqual({ ok: false, reason: "The amount was changed after you signed." });
    expect(JSON.parse(f.mock.calls[0][1]!.body as string)).toMatchObject({ intentId: "pi-1", assertion: { type: "public-key" } });
  });

  it("confirm: a dismissed screen lock never reaches the bank", async () => {
    const { startAuthentication } = await import("@simplewebauthn/browser");
    vi.mocked(startAuthentication).mockRejectedValueOnce(new Error("NotAllowedError"));
    const f = vi.fn<typeof fetch>();
    const res = await createApi("/api", f).confirm({ paymentIntent: { id: "pi-1" }, authOptions: { challenge: "c" } } as never);
    expect(res).toEqual({ ok: false, reason: t.passkeyCancelled });
    expect(f).not.toHaveBeenCalled();
  });

  it("waitForGuardian polls the guardian channel until this payment's decision arrives", async () => {
    vi.useFakeTimers();
    const f = fetchOnce(
      json([{ id: 1, ts: "x", channel: "guardian", type: "decision", payload: { intentId: "other", decision: "allow" } }]),
      json([{ id: 2, ts: "x", channel: "guardian", type: "decision", payload: { intentId: "pi-1", decision: "block" } }]),
    );
    const decision = createApi("/api", f).waitForGuardian("pi-1", new AbortController().signal);
    await vi.advanceTimersByTimeAsync(700);
    expect(await decision).toBe("block");
    expect(f.mock.calls[1][0]).toBe("/api/events?since=1&channel=guardian");
    vi.useRealTimers();
  });

  it("waitForGuardian stops when aborted", async () => {
    const ctrl = new AbortController();
    const wait = createApi("/api", vi.fn(async () => json([]))).waitForGuardian("pi-1", ctrl.signal);
    ctrl.abort();
    await expect(wait).rejects.toBeDefined();
  });
});

describe("fixture client", () => {
  const now = () => Date.parse("2026-11-27T12:00:00+05:00");

  it("serves seed-like data with the history filters", async () => {
    const api = createFixtureApi(now);
    expect((await api.summary()).balance).toBe(84350);
    expect(await api.transactions({ day: "today" })).toHaveLength(1);
    expect((await api.transactions({ count: 10 })).some((x) => x.flaggedMemo)).toBe(true);
    expect((await api.transactions({ payee: "ali khan" }))[0].counterparty).toBe("ALI KHAN");
  });

  it("assesses risk like the docs/07 rules", async () => {
    const api = createFixtureApi(now);
    const level = async (payeeId: string, amount: number, onCall = false) =>
      (await api.prepare({ kind: "transfer", payeeId, amount, onCall })).paymentIntent.risk.level;
    expect(await level("p-ali-khan", 5000)).toBe("low");
    expect(await level("p-ali-khan", 25000)).toBe("medium");
    expect(await level("p-bilal-ahmed", 50000)).toBe("high");
    expect(await level("p-bilal-ahmed", 500, true)).toBe("high");
  });

  it("executes once per prepared payment and moves the balance", async () => {
    const api = createFixtureApi(now);
    const p = await api.prepare({ kind: "transfer", payeeId: "p-ali-khan", amount: 5000 });
    expect((await api.confirm(p)).ok).toBe(true);
    expect((await api.confirm(p)).ok).toBe(false);
    expect((await api.summary()).balance).toBe(79350);
  });

  it("parses the demo phrases", async () => {
    const api = createFixtureApi(now);
    const parse = async (text: string) => (await api.intent(text)).intent;
    expect(await parse("send 5000 to Ali")).toEqual({ type: "send_money", payee: "ali", amount: 5000 });
    expect(await parse("send money to Bilal")).toEqual({ type: "send_money", payee: "bilal", amount: 0 });
    expect(await parse("pay my electricity bill")).toEqual({ type: "pay_bill" });
    expect(await parse("what note is this")).toEqual({ type: "scan", mode: "note" });
    expect(await parse("what did I spend yesterday")).toEqual({ type: "history", day: "yesterday" });
    expect(await parse("sing a song")).toEqual({ type: "unknown" });
  });
});
