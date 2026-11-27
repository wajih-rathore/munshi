// POST /api/passkey/login/options: WebAuthn sign-in options.
import { loginOptions, rpFromRequest } from "@/server/passkey/webauthn";

export async function POST(req: Request) {
  return Response.json(await loginOptions(rpFromRequest(req)));
}
