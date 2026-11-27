// Payee fuzzy/phonetic matching ("ali" -> Ali Khan, Ali Raza). Returns ranked candidates and a confidence;
// callers ask a question when it is ambiguous, never guess. Pure and isomorphic; unit-tested.
import type { Payee } from "@/lib/contracts";

export type PayeeCandidate = { payee: Payee; score: number }; // score 0..1

export type PayeeMatch = {
  candidates: PayeeCandidate[]; // best first
  confidence: number; // 0..1, low when the top two are close
};

export function matchPayee(spoken: string, payees: Payee[]): PayeeMatch {
  throw new Error("not implemented");
}
