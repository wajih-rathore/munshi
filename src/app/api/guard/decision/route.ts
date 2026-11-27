// POST /api/guard/decision: guardian allows or blocks a pending payment.
// Allow opens a fresh 60 s approval window (new nonce) and returns its passkey options; the Verbi client also receives
// them on the guardian event channel.
// shortcut: no guardian authentication (single demo pairing); add a paired-device token before real use.
import { z } from "zod";
import { fail, readJson } from "@/server/http";
import { rpFromRequest } from "@/server/passkey/webauthn";
import { decideForGuardian } from "@/server/payments";

const Body = z.object({ intentId: z.string().min(1), decision: z.enum(["allow", "block"]) });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const result = await decideForGuardian(body.intentId, body.decision, rpFromRequest(req));
  return "ok" in result ? fail(result.status, result.reason) : Response.json(result);
}
