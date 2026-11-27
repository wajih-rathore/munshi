// POST /api/passkey/register/options: WebAuthn registration options for the device passkey (UV required).
import { registrationOptions, rpFromRequest } from "@/server/passkey/webauthn";

export async function POST(req: Request) {
  return Response.json(await registrationOptions(rpFromRequest(req)));
}
