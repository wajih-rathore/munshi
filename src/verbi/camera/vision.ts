// /api/vision client (contract in docs/07): bank notes always, bills when on-device OCR is not confident.
// The response is AI output, so it is validated here before anything speaks it.
import { z } from "zod";
import type { BillInfo } from "@/lib/contracts";
import { captureFrame } from "./capture";

export type NoteValue = 10 | 20 | 50 | 100 | 500 | 1000 | 5000;

const Note = z.object({ note: z.literal([10, 20, 50, 100, 500, 1000, 5000]) });
const Bill = z.object({
  biller: z.string().min(1),
  consumerNumber: z.string().min(1),
  month: z.string().min(1),
  amountDue: z.number().positive(),
  dueDate: z.string().min(1),
  amountAfterDue: z.number().positive().optional(),
}) satisfies z.ZodType<BillInfo>;

async function askVision<T>(imageBase64: string, kind: "bill" | "note", schema: z.ZodType<T>, baseUrl: string): Promise<T> {
  const res = await fetch(`${baseUrl}/vision`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ imageBase64, kind }),
  });
  if (!res.ok) throw new Error(`/vision answered ${res.status}`);
  return schema.parse(await res.json());
}

/** `imageBase64` is Still.base64 from captureDocument(). */
export function readBillWithVision(imageBase64: string, baseUrl = "/api"): Promise<BillInfo> {
  return askVision(imageBase64, "bill", Bill, baseUrl);
}

/** Sends the current frame (the note held up to the camera) and returns its value. */
export async function readNote(video: HTMLVideoElement, baseUrl = "/api"): Promise<NoteValue> {
  return (await askVision(captureFrame(video).base64, "note", Note, baseUrl)).note;
}
