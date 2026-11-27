// POST /api/passkey/login/verify: verify the sign-in assertion.
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { en } from "@/lib/i18n/en-server";
import { fail, readJson } from "@/server/http";
import { rpFromRequest, verifyLogin, WebAuthnResponseSchema } from "@/server/passkey/webauthn";

const Body = WebAuthnResponseSchema;

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const result = await verifyLogin(body as unknown as AuthenticationResponseJSON, rpFromRequest(req));
  return result.verified ? Response.json(result) : fail(401, en.passkey.signInFailed, result);
}
