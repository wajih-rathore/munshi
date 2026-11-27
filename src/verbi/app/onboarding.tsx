"use client";
// TODO(onboarding): stand-in until `VerbiOnboarding` from src/verbi/onboarding (another agent) is on main; then import
// that instead and delete this file. It finishes at once, so /verbi goes straight to B2.
import { useEffect } from "react";

export const ONBOARDED_KEY = "verbi.onboarded"; // "1" once onboarding is done on this phone

export function VerbiOnboarding({ onDone }: { onDone: () => void }) {
  useEffect(() => onDone(), [onDone]);
  return null;
}
