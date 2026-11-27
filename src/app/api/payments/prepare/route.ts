// POST /api/payments/prepare: -> {paymentIntent, authOptions}. Runs risk rules and raises the guardian request when needed.
import { z } from "zod";
import { notImplemented, readJson } from "@/server/http";

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("transfer"), payeeId: z.string().min(1), amount: z.number().positive(), onCall: z.boolean().optional() }),
  z.object({ kind: z.literal("qr"), qr: z.string().min(1).max(512), amount: z.number().positive().optional(), onCall: z.boolean().optional() }),
  z.object({
    kind: z.literal("bill"),
    bill: z.object({ biller: z.string().min(1), consumerNumber: z.string().min(1).max(30) }),
    amount: z.number().positive(),
    onCall: z.boolean().optional(),
  }),
]);

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
