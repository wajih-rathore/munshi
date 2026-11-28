// Urdu speech in (issue #28), keyless: MockProvider's Roman Urdu and Urdu keywords with the real money.ts and names.ts,
// through POST /api/intent; and the language reaching Whisper through POST /api/stt.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as reset from "@/app/api/demo/reset/route";
import * as intent from "@/app/api/intent/route";
import * as stt from "@/app/api/stt/route";
import type { Intent } from "@/lib/contracts";
import { BANK_KEYS, PAYEES } from "@/server/bank/seed";
import { getStore } from "@/server/store/store";
import { call, ORIGIN, post } from "@/server/testing/http";
import { parseCommand } from "./mock";

describe("MockProvider: Roman Urdu and Urdu", () => {
  it.each<[string, Intent]>([
    ["mera balance kitna hai", { type: "balance" }],
    ["میرا بیلنس کتنا ہے؟", { type: "balance" }],
    ["baqaya kitna hai", { type: "balance" }],
    ["mere paas kitne paise hain", { type: "balance" }],
    ["Ali Aan ko paanch hazaar bhej do", { type: "send_money", payee: "Ali Aan", amount: 5000 }],
    ["علی آن کو پانچ ہزار بھیج دو", { type: "send_money", payee: "علی آن", amount: 5000 }],
    ["Ali ko 5000 bhejo.", { type: "send_money", payee: "Ali", amount: 5000 }],
    ["paanch hazaar Akif ko bhej dein", { type: "send_money", payee: "Akif", amount: 5000 }],
    ["عاکف کو دو ہزار بھیجو", { type: "send_money", payee: "عاکف", amount: 2000 }],
    ["Sagar ko 2.5 lakh send kar do", { type: "send_money", payee: "Sagar", amount: 250_000 }],
    ["Ali Aan ko paise bhej do", { type: "send_money", payee: "Ali Aan", amount: 0 }],
    ["paise bhejo", { type: "send_money", payee: "", amount: 0 }],
    ["bijli ka bill dena hai", { type: "pay_bill" }],
    ["بجلی کا بل", { type: "pay_bill" }],
    ["ruk jao", { type: "cancel" }],
    ["nahi", { type: "cancel" }],
    ["نہیں، رک جاؤ", { type: "cancel" }],
  ])("%s", (text, expected) => {
    expect(parseCommand(text)).toEqual(expected);
  });

  it("a name with بل in it is not a bill", () => {
    expect(parseCommand("بلال احمد کو بھیجو")).toEqual({ type: "send_money", payee: "بلال احمد", amount: 0 });
  });
});

describe("POST /api/intent in Urdu (keyless)", () => {
  beforeEach(async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    await getStore().clear();
    await reset.POST();
  });
  afterEach(() => vi.unstubAllEnvs());
  const say = async (text: string, context?: object) => (await call(intent.POST(post("/api/intent", { text, context })))).body;

  it("mera balance kitna hai -> balance", async () => {
    expect((await say("mera balance kitna hai")).intent).toEqual({ type: "balance" });
  });

  it.each(["Ali Aan ko paanch hazaar bhej do", "علی آن کو پانچ ہزار بھیج دو"])("%s -> 5000 to Ali Aan", async (text) => {
    expect(await say(text)).toEqual({ intent: { type: "send_money", payee: "Ali Aan", amount: 5000 }, payeeId: "ali-aan" });
  });

  it.each([
    ["Sagar ko 5000 bhejo", "Sagar Mehmood", "sagar-mehmood"],
    ["عاکف کو پانچ ہزار بھیج دو", "Akif Jawad", "akif-jawad"],
    ["وجیہ کو 5000 bhejo", "Wajih Rathore", "wajih-rathore"],
  ])("%s -> %s with no question", async (text, nickname, payeeId) => {
    expect(await say(text)).toEqual({ intent: { type: "send_money", payee: nickname, amount: 5000 }, payeeId });
  });

  it("Ali ko 5000 bhejo asks when two Alis are saved, and an Urdu answer picks one", async () => {
    const alis = [...PAYEES, { id: "ali-qureshi", nickname: "Ali Qureshi", accountTitle: "ALI QURESHI", bank: "Sahulat Bank", accountTail: "2468", isNew: false }];
    await getStore().set(BANK_KEYS.payees, alis); // made-up look-alike: the team has only one Ali
    const first = await say("Ali ko 5000 bhejo");
    expect(first).toMatchObject({ intent: { type: "send_money", payee: "Ali", amount: 5000 }, candidates: ["Ali Aan", "Ali Qureshi"] });
    expect(first.clarify).toEqual(expect.any(String));
    const second = await say("علی قریشی", { pending: first.intent, candidates: first.candidates });
    expect(second).toEqual({ intent: { type: "send_money", payee: "Ali Qureshi", amount: 5000 }, payeeId: "ali-qureshi" });
  });

  it("ruk jao cancels a pending question", async () => {
    const first = await say("Ali Aan ko paise bhej do");
    expect(first).toMatchObject({ payeeId: "ali-aan", clarify: expect.any(String) }); // how much?
    expect(await say("ruk jao", { pending: first.intent })).toEqual({ intent: { type: "cancel" } });
  });

  it("an amount answered in Urdu fills the pending payment", async () => {
    const first = await say("Ali Aan ko paise bhej do");
    expect(await say("پانچ ہزار روپے", { pending: first.intent })).toEqual({
      intent: { type: "send_money", payee: "Ali Aan", amount: 5000 },
      payeeId: "ali-aan",
    });
  });
});

describe("POST /api/stt passes the language to Whisper", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    ["?lang=ur", "ur"],
    ["", null],
    ["?lang=fr", null], // only "ur" is passed on
  ])("%j -> language %s", async (query, language) => {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    const fetch = vi.fn(async () => Response.json({ text: "ok" }));
    vi.stubGlobal("fetch", fetch);
    const req = new Request(`${ORIGIN}/api/stt${query}`, { method: "POST", headers: { "content-type": "audio/webm" }, body: "x" });
    expect((await call(stt.POST(req))).body).toEqual({ text: "ok" });
    const form = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData;
    expect(form.get("language")).toBe(language);
  });
});
