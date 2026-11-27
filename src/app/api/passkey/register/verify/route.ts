// POST /api/passkey/register/verify: verify the attestation and store the credential.
import { WebAuthnResponseSchema } from "@/server/passkey/webauthn";
import { notImplemented, readJson } from "@/server/http";

const Body = WebAuthnResponseSchema;

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
