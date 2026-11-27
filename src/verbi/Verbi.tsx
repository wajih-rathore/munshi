"use client";
// Placeholder for the audio-first surface (screens/, audio/, speech/, camera/, dialogue/ come next).
import { en } from "@/lib/i18n/en";

/** How Verbi reaches the host bank's API: the seam a partner bank replaces. */
export type BankClient = { baseUrl: string };

export type VerbiProps = { bankClient?: BankClient }; // default { baseUrl: "/api" }

export function Verbi(props: VerbiProps) {
  return (
    <main
      aria-label={en.verbi.surfaceLabel}
      className="flex min-h-dvh flex-1 items-center justify-center bg-black text-neutral-400"
    >
      <p>{en.verbi.holdToTalk}</p>
    </main>
  );
}
