// Payment risk rules (docs/07 "Risk rules"): low = hold + passkey; medium = spoken warning + 10 s cancel window;
// high = cooldown + guardian approval + second hold; blocked = explain and offer help. Reasons in plain words, never a score.
import type { Payee, RiskAssessment } from "@/lib/contracts";
import { enCoreLib } from "@/lib/i18n/en-core-lib";

export type RiskInput = {
  payee: Payee;
  amount: number; // PKR
  usualAmount: number; // typical outgoing amount for this user; 0 when there is no history
  onCall: boolean; // client flag "on a call"
  scamPhrases: string[]; // from findScamPhrases() on the utterance
  at: Date; // for the unusual-time rule
  failedAttempts: number;
  helperMode: boolean;
};

const MAX_FAILED_ATTEMPTS = 3;
const MEDIUM_AT = 2; // points; one strong signal (new payee, on a call) is a warning
const HIGH_AT = 4; // two strong signals, or a scam phrase plus anything, needs the guardian
const COOLDOWN = { low: 0, medium: 10, high: 30, blocked: 0 }; // seconds; high is short so the demo can show it
const PKT_OFFSET_HOURS = 5; // Pakistan has no DST

export function assessRisk(input: RiskInput): RiskAssessment {
  const r = enCoreLib.risk;
  if (input.failedAttempts >= MAX_FAILED_ATTEMPTS)
    return { level: "blocked", reasons: [r.tooManyFailures], cooldownSeconds: COOLDOWN.blocked, requiresGuardian: false };

  const signals: [points: number, reasons: string[]][] = [];
  if (input.payee.isNew) signals.push([2, [r.newPayee]]);
  if (input.usualAmount > 0 && input.amount >= 5 * input.usualAmount) signals.push([2, [r.muchLarger]]);
  else if (input.usualAmount > 0 && input.amount >= 2 * input.usualAmount) signals.push([1, [r.larger]]);
  if (input.onCall) signals.push([2, [r.onCall]]);
  if (input.scamPhrases.length) {
    const known = input.scamPhrases.filter((c): c is keyof typeof enCoreLib.scamReasons => Object.hasOwn(enCoreLib.scamReasons, c));
    signals.push([3, [r.scamWords, ...new Set(known.map((c) => enCoreLib.scamReasons[c]))]]);
  }
  const hour = (input.at.getUTCHours() + PKT_OFFSET_HOURS) % 24;
  if (hour >= 23 || hour < 6) signals.push([1, [r.lateNight]]);
  if (input.failedAttempts > 0) signals.push([1, [r.failedBefore]]);
  if (input.helperMode) signals.push([2, [r.helper]]);

  const points = signals.reduce((sum, [p]) => sum + p, 0);
  const level = points >= HIGH_AT ? "high" : points >= MEDIUM_AT ? "medium" : "low";
  return {
    level,
    reasons: signals.flatMap(([, reasons]) => reasons),
    cooldownSeconds: COOLDOWN[level],
    requiresGuardian: level === "high",
  };
}
