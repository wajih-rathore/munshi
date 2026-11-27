// Single place for names and feature flags. The product is "Munshi" (the code keeps the working name verbi).
export const APP_NAME = "Munshi";
export const BANK_NAME = "Sahulat Bank";

export const FLAGS = {
  urdu: false, // ur.ts strings and the ur_PK voice come later
  liveMirror: true, // demo-only captions channel to the presenter console
  familyGuard: true, // guardian approval for high-risk payments
} as const;
