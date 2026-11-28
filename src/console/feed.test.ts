import { describe, expect, it } from "vitest";
import type { VerbiEvent } from "@/lib/contracts";
import { applyEvents, bankFields, EMPTY_FEED, EventsResponse, MAX_LINES, resetFeed, shouldStick } from "./feed";

let seq = 0;
const ev = (channel: VerbiEvent["channel"], type: string, payload: unknown): VerbiEvent => ({ id: ++seq, ts: "2026-11-27T10:00:00Z", channel, type, payload });

describe("captions", () => {
  it("puts earcons in front of the line they introduce", () => {
    const feed = applyEvents(EMPTY_FEED, [
      ev("mirror", "earcon", { name: "listenStart" }),
      ev("mirror", "caption", { speaker: "user", text: "Pay my electricity bill" }),
      ev("mirror", "earcon", { name: "understood" }),
      ev("mirror", "earcon", { name: "tick" }),
      ev("mirror", "caption", { speaker: "verbi", text: "Pay it?" }),
      ev("mirror", "caption", { speaker: "user", text: "Yes" }),
      ev("mirror", "caption", { text: "No speaker given" }),
    ]);
    expect(feed.lines.map(({ earcons, speaker, text }) => ({ earcons, speaker, text }))).toEqual([
      { earcons: ["listenStart"], speaker: "user", text: "Pay my electricity bill" },
      { earcons: ["understood", "tick"], speaker: "verbi", text: "Pay it?" },
      { earcons: [], speaker: "user", text: "Yes" },
      { earcons: [], speaker: undefined, text: "No speaker given" },
    ]);
  });

  it("rolls up to the last lines and skips malformed or repeated events", () => {
    const events = Array.from({ length: MAX_LINES + 2 }, (_, i) => ev("mirror", "caption", { speaker: "verbi", text: `line ${i}` }));
    const feed = applyEvents(EMPTY_FEED, [...events, ev("mirror", "caption", { speaker: "bank", text: "x" }), ...events]);
    expect(feed.lines.map((l) => l.text)).toEqual(Array.from({ length: MAX_LINES }, (_, i) => `line ${i + 2}`));
  });

  it("sticks to the bottom only when the reader is within 40 px of it", () => {
    expect(shouldStick(500, 1000, 500)).toBe(true);
    expect(shouldStick(460, 1000, 500)).toBe(true);
    expect(shouldStick(100, 1000, 500)).toBe(false);
  });

  it("tracks the bystander screen, ignoring unknown states", () => {
    const feed = applyEvents(EMPTY_FEED, [ev("mirror", "screen", { state: "holding" }), ev("mirror", "screen", { state: "selfie" })]);
    expect(feed.screen).toEqual({ state: "holding" });
  });
});

describe("bank and red team", () => {
  it("keeps the newest bank request first and only claims 'no audio' while the log says so", () => {
    const a = applyEvents(EMPTY_FEED, [
      ev("bank", "balance.inquiry", { result: "ok", audioReceived: false, transcriptReceived: false }),
      ev("bank", "transfer", { amount: 5000, audioReceived: false, transcriptReceived: false }),
    ]);
    expect(a.requests.map((r) => r.type)).toEqual(["transfer", "balance.inquiry"]);
    expect([a.audioReceived, a.transcriptReceived]).toEqual([false, false]);
    const b = applyEvents(a, [ev("bank", "stt", { audioReceived: true })]);
    expect(b.audioReceived).toBe(true);
  });

  it("records the latest result per attack and ignores bad payloads", () => {
    const feed = applyEvents(EMPTY_FEED, [
      ev("redteam", "voice", { attack: "voice", blocked: false, reason: "first" }),
      ev("redteam", "voice", { attack: "voice", blocked: true, reason: "No passkey." }),
      ev("redteam", "memo", { attack: "memo" }),
    ]);
    expect(feed.attacks).toEqual({ voice: { attack: "voice", blocked: true, reason: "No passkey." } });
  });

  it("reset clears the panels but keeps the cursor", () => {
    const feed = applyEvents(EMPTY_FEED, [ev("mirror", "caption", { speaker: "user", text: "hi" })]);
    expect(resetFeed(feed)).toEqual({ ...EMPTY_FEED, since: feed.since });
  });
});

describe("bankFields", () => {
  it("shows structured fields only, in the bank's words", () => {
    expect(
      bankFields({
        intentId: "3f2a8c1e-0b7d-4a51-9e0f-6c2d1b8a7e44",
        kind: "transfer",
        payeeId: "bilal-ahmed-traders-karachi-branch",
        amount: 50000,
        currency: "PKR",
        noncePresent: true,
        expiresAt: "2026-11-27T10:01:00Z",
        signatureValid: false,
        request: { consumerNumber: "0412345678901", nested: { deep: 1 } },
        audioReceived: false,
        transcriptReceived: false,
      }),
    ).toEqual([
      ["kind", "transfer"],
      ["payee_id", "bilal-ahmed-traders-k…"],
      ["amount", "50000.00 PKR"],
      ["nonce", "present"],
      ["expiry", "present"],
      ["signature", "invalid"],
      ["consumer_number", "0412345678901"],
    ]);
  });
  it("returns nothing for a non-object payload", () => {
    expect(bankFields("free text")).toEqual([]);
  });
});

describe("EventsResponse", () => {
  it("accepts the events route's body", () => {
    expect(EventsResponse.safeParse([ev("bank", "x", {})]).success).toBe(true);
    expect(EventsResponse.safeParse({ events: [ev("bank", "x", {})] }).success).toBe(false);
  });
});
