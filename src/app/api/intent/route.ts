// POST /api/intent: {text, context} -> IntentResult {intent, say?, clarify?, candidates?, payeeId?} (server/ai/understand.ts).
import { z } from "zod";
import { IntentSchema } from "@/server/ai/intent-schema";
import { understand } from "@/server/ai/understand";
import { readJson } from "@/server/http";

const Body = z.object({
  text: z.string().trim().min(1).max(500),
  context: z
    .object({
      onCall: z.boolean().optional(),
      pending: IntentSchema.optional(),
      candidates: z.array(z.string().max(100)).max(10).optional(),
    })
    .optional(),
});

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return Response.json(await understand(body.text, body.context));
}
