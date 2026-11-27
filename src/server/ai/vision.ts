// Shared vision bits: validation of model output for bills and banknotes, and the "couldn't read it" error.
import { z } from "zod";
import type { NoteValue } from "./provider";

export const NOTE_VALUES: NoteValue[] = [10, 20, 50, 100, 500, 1000, 5000];

/** The image could not be read (the route answers 422, not 5xx). */
export class UnreadableImageError extends Error {}

const pkr = z.preprocess((v) => (typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : v), z.number().positive());

export const BillInfoSchema = z.object({
  biller: z.string().trim().min(1).max(40),
  consumerNumber: z.preprocess((v) => (typeof v === "string" ? v.replace(/\D/g, "") : v), z.string().regex(/^\d{6,20}$/)),
  month: z.string().trim().min(1).max(40),
  amountDue: pkr,
  dueDate: z.string().trim().min(1).max(20),
  amountAfterDue: pkr.optional(),
});

export const NoteSchema = z.object({
  note: z.coerce.number().refine((n): n is NoteValue => NOTE_VALUES.includes(n as NoteValue)),
});
