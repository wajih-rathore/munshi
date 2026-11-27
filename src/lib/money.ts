// Spoken amounts <-> PKR. Parse "five thousand", "2.5 lakh", "fifty k"; format "Rs 5,000" and "five thousand rupees".
// Pure and isomorphic; unit-tested.

/** Spoken or typed amount -> PKR number, or null when it is not an amount (never guess). */
export function parseAmount(spoken: string): number | null {
  throw new Error("not implemented");
}

/** 5000 -> "Rs 5,000" (display). */
export function formatPkr(amount: number): string {
  throw new Error("not implemented");
}

/** 5000 -> "five thousand rupees" (what Verbi speaks). */
export function amountInWords(amount: number): string {
  throw new Error("not implemented");
}
