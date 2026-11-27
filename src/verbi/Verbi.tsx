"use client";
// The drop-in module: the bank mounts <Verbi /> full-screen and Verbi does the rest (src/verbi/app).
import { VerbiApp } from "./app/VerbiApp";

/** How Verbi reaches the host bank's API: the seam a partner bank replaces. */
export type BankClient = { baseUrl: string };

export type VerbiProps = { bankClient?: BankClient }; // default { baseUrl: "/api" }

export function Verbi({ bankClient }: VerbiProps) {
  return <VerbiApp baseUrl={bankClient?.baseUrl} />;
}
