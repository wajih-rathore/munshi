"use client";
import { useState } from "react";
import { VerbiOnboarding } from "@/verbi/onboarding";

export function OnboardingDemo() {
  const [done, setDone] = useState(false);
  return done ? (
    <main className="grid min-h-dvh place-items-center">
      <p data-testid="onboarding-done">Onboarding done</p>
    </main>
  ) : (
    <VerbiOnboarding onDone={() => setDone(true)} />
  );
}
