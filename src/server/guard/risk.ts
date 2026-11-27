// Payment risk rules (docs/07 "Risk rules"): low = hold + passkey; medium = spoken warning + 10 s cancel window;
// high = cooldown + guardian approval + second hold; blocked = explain and offer help. Reasons in plain words, never a score.
import type { Payee, RiskAssessment } from "@/lib/contracts";

export type RiskInput = {
  payee: Payee;
  amount: number; // PKR
  usualAmount: number; // typical outgoing amount for this user
  onCall: boolean; // client flag "on a call"
  scamPhrases: string[]; // from findScamPhrases() on the utterance
  at: Date; // for the unusual-time rule
  failedAttempts: number;
  helperMode: boolean;
};

export function assessRisk(input: RiskInput): RiskAssessment {
  throw new Error("not implemented");
}
