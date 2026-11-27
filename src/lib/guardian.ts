// The guardian of an account: who Munshi's status row shows, and the number "Call Ammi" dials on the guardian page.
import { z } from "zod";
import { GUARDIAN_FACE_IDS } from "@/ui/faces";

/** "0300 1234567", "0300-1234567" or "+923001234567" -> "+923001234567"; null when it is not a Pakistani mobile number. */
export function normalisePhone(input: string): string | null {
  const m = /^(?:\+92|0)(3\d{9})$/.exec(input.replace(/[\s-]/g, ""));
  return m ? `+92${m[1]}` : null;
}

/** Stored shape. `phone` is the account holder's number (the one "Call Ammi" dials), null until someone sets it. */
export const GuardianSchema = z.object({
  name: z.string().trim().min(1).max(40),
  face: z.enum(GUARDIAN_FACE_IDS),
  phone: z.string().nullable(),
});
export type Guardian = z.infer<typeof GuardianSchema>;

/** The demo guardian, until someone sets another in the bank app (a demo reset puts Hamza back). */
export const DEFAULT_GUARDIAN: Guardian = { name: "Hamza", face: "f2", phone: null };

/** What the bank app sends: the phone may be typed with spaces or dashes, or left empty. */
export const GuardianInputSchema = GuardianSchema.extend({
  phone: z
    .string()
    .trim()
    .refine((s) => s === "" || normalisePhone(s) !== null, "Use a Pakistani mobile number like 0300 1234567")
    .transform((s) => (s === "" ? null : normalisePhone(s))),
});
