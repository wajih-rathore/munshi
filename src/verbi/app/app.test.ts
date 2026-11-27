import { describe, expect, it, vi } from "vitest";
import type { PaymentIntent } from "@/lib/contracts";
import { createFixtureApi, type Prepared } from "@/verbi/client";
import { initialState, type Flow, type State } from "@/verbi/dialogue";
import { DEMO_FACES } from "@/ui/faces";
import { withFreshChallenge } from "./api";
import { mirrorScreen, pickEvent, toContext, toView, type Local } from "./view";

const LOCAL: Local = { answered: null, rate: "normal", detail: "short", cameraTone: true, ear: false };
const prepared = (over: Partial<PaymentIntent> = {}): Prepared => ({
  paymentIntent: {
    id: "pi-1", kind: "transfer", payeeId: "ali-khan", payeeName: "Ali Khan", accountTitle: "ALI KHAN", accountTail: "4521",
    amount: 5000, currency: "PKR", nonce: "n", expiresAt: new Date(Date.now() + 60_000).toISOString(), status: "pending",
    risk: { level: "high", reasons: ["This is a new person."], cooldownSeconds: 0, requiresGuardian: true }, readBack: "",
    ...over,
  },
  authOptions: { challenge: "c" },
});
const at = (screen: State["screen"], flow: Flow, over: Partial<State> = {}) => initialState({ privacy: "private", screen, flow, ...over });

describe("engine state -> screen", () => {
  it("home: phases, the error state after a miss, and frozen", () => {
    expect(toView(at("home", { kind: "none" }, { phase: "listening" }), LOCAL)).toEqual({ screen: "home", phase: "listening" });
    expect(toView(at("home", { kind: "none" }, { misses: 1 }), LOCAL)).toEqual({ screen: "home", phase: "error" });
    expect(toView(at("home", { kind: "none" }, { frozen: true }), LOCAL)).toEqual({ screen: "frozen", kind: "frozen" });
    expect(toView(at("unlock", { kind: "unlock" }, { frozen: true }), LOCAL)).toEqual({ screen: "frozen", kind: "locked" });
  });

  it("confirm: read-back while speaking, then ready; signing, receipt and the bank's reason", () => {
    const p = prepared();
    const payee = { name: "Ali Khan", photo: DEMO_FACES.aliKhan };
    expect(toView(at("confirm", { kind: "confirm", prepared: p }, { phase: "speaking" }), LOCAL)).toEqual({ screen: "confirm", payee, amount: 5000, state: "readback" });
    expect(toView(at("confirm", { kind: "confirm", prepared: p }), LOCAL)).toMatchObject({ state: "ready" });
    expect(toView(at("confirm", { kind: "cancel_window", prepared: p, left: 7 }), LOCAL)).toMatchObject({ state: "cooldown", secondsLeft: 7 });
    expect(toView(at("confirm", { kind: "signing", prepared: p }), LOCAL)).toMatchObject({ state: "signing" });
    expect(toView(at("confirm", { kind: "done", outcome: "paid", prepared: p }), LOCAL)).toMatchObject({ state: "success" });
    expect(toView(at("confirm", { kind: "done", outcome: "failed", prepared: p, reason: "No." }), LOCAL)).toMatchObject({ state: "failed", reason: "No." });
  });

  it("guard pause: asks, waits once answered, shows the block; a bill payee gets the biller's face", () => {
    const p = prepared();
    expect(toView(at("guard_pause", { kind: "guardian", prepared: p }), LOCAL)).toEqual({ screen: "guard", reasons: ["This is a new person."], state: "asking" });
    expect(toView(at("guard_pause", { kind: "guardian", prepared: p }), { ...LOCAL, answered: "pi-1" })).toMatchObject({ state: "waiting" });
    expect(toView(at("guard_pause", { kind: "done", outcome: "blocked", prepared: p }), LOCAL)).toMatchObject({ screen: "guard", state: "blocked" });
    const bill = prepared({ payeeId: "bill:LESCO:04111153456789", payeeName: "LESCO" });
    expect(toView(at("confirm", { kind: "confirm", prepared: bill }), LOCAL)).toMatchObject({ payee: { photo: DEMO_FACES.lesco } });
  });

  it("scam x-ray: input, analysing, the quoted verdict; camera screens are not views", () => {
    expect(toView(at("scam_xray", { kind: "none" }), LOCAL)).toEqual({ screen: "scam", state: "input" });
    expect(toView(at("scam_xray", { kind: "wait", for: "scam", text: "x" }), LOCAL)).toEqual({ screen: "scam", state: "analysing" });
    const verdict = { verdict: "scam" as const, reasons: ["It asks for a fee."], say: "" };
    expect(toView(at("scam_xray", { kind: "verdict", quote: "Pay Rs 500", verdict }), LOCAL)).toEqual({
      screen: "scam", state: "verdict", verdict: "scam", quote: "Pay Rs 500", reasons: ["It asks for a fee."],
    });
    expect(toView(at("camera_bill", { kind: "camera", mode: "bill" }), LOCAL)).toBeNull();
  });

  it("status strip: nothing chosen reads as quiet; private keeps the chosen earphones or phone", () => {
    expect(toContext(initialState(), null, null)).toEqual({ privacy: "quiet", audio: "vibration", guardian: null, frozen: false });
    expect(toContext(initialState({ privacy: "private" }), "phone", null).audio).toBe("phone");
    expect(toContext(initialState({ privacy: "open" }), "phone", null).audio).toBe("speaker");
  });

  it("menu tiles work like saying them; settings opens its screen", () => {
    expect(pickEvent("balance")).toEqual({ type: "intent", intent: { type: "balance" } });
    expect(pickEvent("send")).toEqual({ type: "intent", intent: { type: "send_money", payee: "", amount: 0 } });
    expect(pickEvent("settings")).toEqual({ type: "open", screen: "settings" });
  });

  it("the console mirror gets a state and the title, never a name or an amount", () => {
    const view = toView(at("confirm", { kind: "signing", prepared: prepared() }), LOCAL);
    expect(mirrorScreen(view, "Confirm payment?")).toEqual({ state: "holding", word: "Confirm payment?" });
    expect(mirrorScreen(null, "")).toEqual({ state: "camera" });
    expect(mirrorScreen({ screen: "home", phase: "thinking" }, "Verbi")).toEqual({ state: "thinking" });
  });
});

describe("fresh passkey challenge (B3: re-prepare when under 15 s remain)", () => {
  const setup = (secondsLeft: number, status: PaymentIntent["status"] = "pending") => {
    const api = createFixtureApi();
    const spy = { prepare: vi.spyOn(api, "prepare"), confirm: vi.spyOn(api, "confirm").mockResolvedValue({ ok: true }) };
    const now = Date.parse("2026-11-27T10:00:00Z");
    const fresh = withFreshChallenge(api, () => now);
    const p = prepared({ status, expiresAt: new Date(now + secondsLeft * 1000).toISOString() });
    return { fresh, spy, p };
  };

  it("signs as prepared while 15 s or more remain", async () => {
    const { fresh, spy, p } = setup(40);
    await fresh.prepare({ kind: "transfer", payeeId: "p-ali-khan", amount: 5000 });
    await fresh.confirm(p);
    expect(spy.prepare).toHaveBeenCalledTimes(1);
    expect(spy.confirm).toHaveBeenCalledWith(p);
  });

  it("prepares the same payment again, silently, when under 15 s remain", async () => {
    const { fresh, spy, p } = setup(10);
    const body = { kind: "transfer" as const, payeeId: "p-ali-khan", amount: 5000 };
    await fresh.prepare(body);
    await fresh.confirm(p);
    expect(spy.prepare).toHaveBeenLastCalledWith(body);
    expect(spy.prepare).toHaveBeenCalledTimes(2);
    expect(spy.confirm.mock.calls[0][0]).not.toBe(p);
  });

  it("never re-prepares a guardian-approved payment (that would ask the guardian again)", async () => {
    const { fresh, spy, p } = setup(5, "awaiting_guardian");
    await fresh.prepare({ kind: "transfer", payeeId: "p-ali-khan", amount: 50000 });
    await fresh.confirm(p);
    expect(spy.confirm).toHaveBeenCalledWith(p);
  });
});

describe("prefs", () => {
  it("private until onboarding saves a choice; bad values fall back; onboarding done is its own key", async () => {
    const store = new Map<string, string>([["verbi.prefs", '{"privacy":"loud","rate":"fast"}']]);
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
    vi.resetModules();
    const { getPrefs, savePrefs } = await import("./prefs");
    expect(getPrefs()).toEqual({ privacy: "private", audio: null, rate: "fast", detail: "short", cameraTone: true, ear: false, onboarded: false });
    savePrefs({ onboarded: true, privacy: "quiet" });
    expect(store.get("verbi.onboarded")).toBe("1");
    expect(JSON.parse(store.get("verbi.prefs")!)).toEqual({ privacy: "quiet", audio: null, rate: "fast", detail: "short", cameraTone: true, ear: false });
    vi.unstubAllGlobals();
  });
});
