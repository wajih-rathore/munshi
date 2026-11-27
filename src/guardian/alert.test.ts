import { describe, expect, it } from "vitest";
import { enCoreLib } from "@/lib/i18n/en-core-lib";
import { GUARD_IDLE, guardReducer, guardianReasons, PendingResponse, type GuardEvent, type GuardState, type PendingIntent } from "./alert";

const r = enCoreLib.risk;
const intent = (id: string): PendingIntent => ({
  id,
  amount: 50_000,
  payeeName: "Bilal Ahmed",
  accountTitle: "BILAL AHMED",
  accountTail: "9032",
  risk: { reasons: [r.newPayee, r.onCall] },
});
const run = (events: GuardEvent[], from: GuardState = GUARD_IDLE) => events.reduce(guardReducer, from);
const pending = (...ids: string[]): GuardEvent => ({ type: "pending", list: ids.map(intent), at: 1 });

describe("guardianReasons", () => {
  it("turns her spoken reasons into short facts, deduplicated, in order", () => {
    expect(guardianReasons([r.newPayee, r.muchLarger, r.onCall, r.scamWords, enCoreLib.scamReasons.caller, r.larger])).toEqual([
      "newPayee",
      "large",
      "onCall",
      "scam",
    ]);
  });
  it("keeps unknown text off the guardian's phone", () => {
    expect(guardianReasons(["send it to 0300-1234567", ""])).toEqual([]);
  });
});

describe("PendingResponse", () => {
  it("accepts the server's PaymentIntent list and drops fields it does not need", () => {
    const parsed = PendingResponse.parse({ pending: [{ ...intent("a"), nonce: "n", status: "awaiting_guardian" }] });
    expect(parsed.pending[0]).toEqual(intent("a"));
  });
  it("rejects a malformed list", () => {
    expect(PendingResponse.safeParse({ pending: [{ id: "a" }] }).success).toBe(false);
  });
});

describe("guardReducer", () => {
  it("raises the first pending request", () => {
    const s = run([pending("a", "b")]);
    expect(s.alert).toMatchObject({ phase: "incoming", intent: { id: "a" } });
  });

  it("block: sending, then blocked and recorded once", () => {
    const s = run([pending("a"), { type: "send" }, pending(), { type: "decided", outcome: "blocked", at: 5 }, pending("a")]);
    expect(s.alert?.phase).toBe("blocked");
    expect(s.history).toEqual([{ id: "a", amount: 50_000, payee: "BILAL AHMED", outcome: "blocked", at: 5 }]);
  });

  it("expires when the request leaves the list before we answer", () => {
    const s = run([pending("a"), pending()]);
    expect(s.alert?.phase).toBe("expired");
    expect(s.history[0].outcome).toBe("expired");
  });

  it("a failed send goes back to incoming, flagged, without recording anything", () => {
    const s = run([pending("a"), { type: "send" }, { type: "failed" }]);
    expect(s.alert).toMatchObject({ phase: "incoming", failed: true });
    expect(s.history).toEqual([]);
    expect(run([{ type: "send" }], s).alert).toMatchObject({ phase: "sending", failed: false });
  });

  it("a new request replaces a finished alert; dismiss returns home", () => {
    const done = run([pending("a"), { type: "send" }, { type: "decided", outcome: "allowed", at: 2 }]);
    expect(run([pending("a", "b")], done).alert).toMatchObject({ phase: "incoming", intent: { id: "b" } });
    expect(run([{ type: "dismiss" }], done).alert).toBeNull();
  });

  it("ignores decisions and dismissals that do not fit the phase", () => {
    const incoming = run([pending("a")]);
    expect(run([{ type: "decided", outcome: "allowed", at: 1 }, { type: "dismiss" }, { type: "failed" }], incoming)).toBe(incoming);
  });
});
