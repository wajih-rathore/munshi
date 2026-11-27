// Single place for names and feature flags. The product is "Munshi" (the code keeps the working name verbi).
export const APP_NAME = "Munshi";
export const BANK_NAME = "Sahulat Bank";

export const FLAGS = {
  urdu: true, // language switch in onboarding and Settings; English stays the default
  liveMirror: true, // demo-only captions channel to the presenter console
  familyGuard: true, // guardian approval for high-risk payments
} as const;
