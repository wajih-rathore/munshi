// POST /api/payments/confirm: {intentId, assertion} -> executes, or rejects with a plain-language reason.
import { z } from "zod";
import { WebAuthnResponseSchema } from "@/server/passkey/webauthn";
import { notImplemented, readJson } from "@/server/http";

const Body = z.object({ intentId: z.string().min(1), assertion: WebAuthnResponseSchema });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
