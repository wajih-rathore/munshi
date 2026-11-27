// POST /api/intent: {text, context} -> IntentResult {intent, say?, clarify?} via getAi().parseIntent.
import { z } from "zod";
import { notImplemented, readJson } from "@/server/http";

const Body = z.object({
  text: z.string().trim().min(1).max(500),
  context: z
    .object({
      onCall: z.boolean().optional(),
      pending: z.looseObject({ type: z.string() }).optional(), // TODO: tighten to the Intent zod schema
      candidates: z.array(z.string().max(100)).max(10).optional(),
    })
    .optional(),
});

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
