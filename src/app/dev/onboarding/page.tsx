// /dev/onboarding: the first-run walkthrough on its own, for review and the e2e check.
import type { Metadata } from "next";
import { OnboardingDemo } from "./OnboardingDemo";
export const metadata: Metadata = { title: "Munshi onboarding", robots: { index: false } };
export default function DevOnboardingPage() {
  return <OnboardingDemo />;
}
