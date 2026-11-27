// A1: Sahulat Bank home (host app), behind the A3 sign-in. The night slab launches Verbi.
import type { Viewport } from "next";
import { BankApp } from "@/bank/BankApp";

// The status bar matches the cobalt header (docs/DESIGN.md §8).
export const viewport: Viewport = { themeColor: "#1F48AE" };

export default function BankPage() {
  return <BankApp />;
}
