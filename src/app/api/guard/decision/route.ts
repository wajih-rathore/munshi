// POST /api/guard/decision: guardian allows or blocks a pending payment -> {paymentIntent}.
// Also published on the guardian event channel as {intentId, decision} (the Verbi client waits on it).
// shortcut: no guardian authentication (single demo pairing); add a paired-device token before real use.
import { z } from "zod";
import { fail, readJson } from "@/server/http";
import { decideForGuardian } from "@/server/payments";

const Body = z.object({ intentId: z.string().min(1), decision: z.enum(["allow", "block"]) });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const result = await decideForGuardian(body.intentId, body.decision);
  return "ok" in result ? fail(result.status, result.reason) : Response.json(result);
}
