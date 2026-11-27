// POST /api/payments/confirm: {intentId, assertion} -> executes, or rejects with a plain-language reason.
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import { rpFromRequest, WebAuthnResponseSchema } from "@/server/passkey/webauthn";
import { fail, readJson } from "@/server/http";
import { confirmPayment } from "@/server/payments";

const Body = z.object({ intentId: z.string().min(1), assertion: WebAuthnResponseSchema });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const result = await confirmPayment(body.intentId, body.assertion as unknown as AuthenticationResponseJSON, rpFromRequest(req));
  return result.ok ? Response.json(result) : fail(result.status, result.reason, { code: result.code });
}
