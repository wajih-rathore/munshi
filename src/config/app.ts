// Single place for names and feature flags. "Verbi" is a working name: rename it here only.
export const APP_NAME = "Verbi";
export const BANK_NAME = "Sahulat Bank";

export const FLAGS = {
  urdu: false, // ur.ts strings and the ur_PK voice come later
  liveMirror: true, // demo-only captions channel to the presenter console
  familyGuard: true, // guardian approval for high-risk payments
} as const;
