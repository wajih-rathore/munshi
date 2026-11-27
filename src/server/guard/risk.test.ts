import { describe, expect, it } from "vitest";
import type { Payee } from "@/lib/contracts";
import { assessRisk, type RiskInput } from "./risk";

const aliKhan: Payee = { id: "ali-khan", nickname: "Ali Khan", accountTitle: "ALI KHAN", bank: "Sahulat Bank", accountTail: "4521", isNew: false };
const bilalAhmed: Payee = { id: "bilal-ahmed", nickname: "Bilal Ahmed", accountTitle: "BILAL AHMED", bank: "Sahulat Bank", accountTail: "9032", isNew: true };

const AFTERNOON = new Date("2026-11-27T10:00:00Z"); // 15:00 in Pakistan
const LATE_NIGHT = new Date("2026-11-27T19:30:00Z"); // 00:30 in Pakistan

const base: RiskInput = {
  payee: aliKhan,
  amount: 5000,
  usualAmount: 5000,
  onCall: false,
  scamPhrases: [],
  at: AFTERNOON,
  failedAttempts: 0,
  helperMode: false,
};
const risk = (over: Partial<RiskInput>) => assessRisk({ ...base, ...over });

describe("assessRisk", () => {
  it.each<[string, Partial<RiskInput>, string]>([
    ["usual payment to a saved payee", {}, "low"],
    ["somewhat more than usual", { amount: 12000 }, "low"],
    ["late at night alone", { at: LATE_NIGHT }, "low"],
    ["no history to compare the amount with", { usualAmount: 0, amount: 1_000_000 }, "low"],
    ["new payee", { payee: bilalAhmed }, "medium"],
    ["on a call", { onCall: true }, "medium"],
    ["scam phrase", { scamPhrases: ["urgency"] }, "medium"],
    ["helper mode", { helperMode: true }, "medium"],
    ["much more than usual", { amount: 25000 }, "medium"],
    ["new payee late at night", { payee: bilalAhmed, at: LATE_NIGHT }, "medium"],
    ["a failed attempt while on a call", { onCall: true, failedAttempts: 1 }, "medium"],
    ["new payee and a large amount", { payee: bilalAhmed, amount: 50000 }, "high"],
    ["new payee while on a call", { payee: bilalAhmed, onCall: true }, "high"],
    ["scam phrase plus on a call", { onCall: true, scamPhrases: ["caller"] }, "high"],
    ["helper mode and a new payee", { payee: bilalAhmed, helperMode: true }, "high"],
    ["too many failed attempts", { failedAttempts: 3 }, "blocked"],
    ["too many failures beats everything", { failedAttempts: 5, payee: bilalAhmed, onCall: true }, "blocked"],
  ])("%s -> %s", (_, over, level) => {
    expect(risk(over).level).toBe(level);
  });

  it("low: hold + passkey only", () => {
    expect(risk({})).toEqual({ level: "low", reasons: [], cooldownSeconds: 0, requiresGuardian: false });
  });

  it("medium: a 10 second cancel window, no guardian", () => {
    expect(risk({ payee: bilalAhmed })).toEqual({
      level: "medium",
      reasons: ["You have not paid this person before."],
      cooldownSeconds: 10,
      requiresGuardian: false,
    });
  });

  it("the demo scam (new payee, Rs 50,000, on a call, scam words) needs the guardian with every reason", () => {
    const a = risk({ payee: bilalAhmed, amount: 50000, onCall: true, scamPhrases: ["caller", "urgency", "caller"] });
    expect(a.level).toBe("high");
    expect(a.requiresGuardian).toBe(true);
    expect(a.cooldownSeconds).toBeGreaterThan(10);
    expect(a.reasons).toEqual([
      "You have not paid this person before.",
      "This is much more than you usually send.",
      "You are on a phone call. Scammers often call and rush people to pay.",
      "What you said sounds like a common scam.",
      "Someone on a phone call is telling you what to do.",
      "There is pressure to act fast.",
    ]);
  });

  it("blocked explains and offers help, without a guardian round-trip", () => {
    const a = risk({ failedAttempts: 3 });
    expect(a.requiresGuardian).toBe(false);
    expect(a.reasons[0]).toMatch(/too many failed attempts/);
  });

  it("uses Pakistan time for the late-night rule", () => {
    expect(risk({ payee: bilalAhmed, at: new Date("2026-11-27T17:59:00Z") }).reasons).not.toContain("It is very late at night."); // 22:59
    expect(risk({ payee: bilalAhmed, at: new Date("2026-11-27T18:00:00Z") }).reasons).toContain("It is very late at night."); // 23:00
    expect(risk({ payee: bilalAhmed, at: new Date("2026-11-27T01:00:00Z") }).reasons).not.toContain("It is very late at night."); // 06:00
  });

  it("unknown scam categories still count, with the generic reason", () => {
    expect(risk({ scamPhrases: ["toString"] }).reasons).toEqual(["What you said sounds like a common scam."]);
  });

  it("never exposes a score or numbers in reasons", () => {
    const all = risk({ payee: bilalAhmed, amount: 50000, onCall: true, scamPhrases: ["otp"], at: LATE_NIGHT, failedAttempts: 1, helperMode: true });
    for (const reason of all.reasons) expect(reason).not.toMatch(/\d|score|point/i);
  });
});
