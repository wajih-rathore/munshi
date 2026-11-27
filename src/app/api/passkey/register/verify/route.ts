// POST /api/passkey/register/verify: verify the attestation and store the credential.
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { en } from "@/lib/i18n/en-server";
import { fail, readJson } from "@/server/http";
import { rpFromRequest, verifyRegistration, WebAuthnResponseSchema } from "@/server/passkey/webauthn";

const Body = WebAuthnResponseSchema;

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const result = await verifyRegistration(body as unknown as RegistrationResponseJSON, rpFromRequest(req));
  return result.verified ? Response.json(result) : fail(400, en.passkey.setupFailed, result);
}
