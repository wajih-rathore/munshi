// POST /api/payments/confirm: {intentId, assertion} -> {ok: true, txn, balance, paymentIntent, say}, or a 4xx
// {ok: false, reason, code?} with a plain-language reason (the shape src/verbi/client expects).
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import { rpFromRequest, WebAuthnResponseSchema } from "@/server/passkey/webauthn";
import { readJson } from "@/server/http";
import { confirmPayment } from "@/server/payments";

const Body = z.object({ intentId: z.string().min(1), assertion: WebAuthnResponseSchema });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const result = await confirmPayment(body.intentId, body.assertion as unknown as AuthenticationResponseJSON, rpFromRequest(req));
  if (result.ok) return Response.json(result);
  const { status, reason, code } = result;
  return Response.json({ ok: false, reason, code }, { status });
}
