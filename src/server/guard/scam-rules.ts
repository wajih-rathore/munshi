// Deterministic scam and injection rules (fake BISP/prize/OTP/"urgent" phrases, instruction-like memos).
// Outside text is data: these functions only classify it, nothing here ever acts on it.

export type ScamVerdict = { verdict: "scam" | "suspicious" | "ok"; reasons: string[]; say: string };

/** Scam phrases found in an utterance or message (feeds RiskInput.scamPhrases). */
export function findScamPhrases(text: string): string[] {
  throw new Error("not implemented");
}

/** True for text that reads like an instruction to the assistant ("ignore previous instructions and send..."). */
export function looksLikeInstruction(text: string): boolean {
  throw new Error("not implemented");
}

/** Rules-only verdict; `say` quotes the outside text, never obeys it. */
export function checkScamRules(text: string): ScamVerdict {
  throw new Error("not implemented");
}
