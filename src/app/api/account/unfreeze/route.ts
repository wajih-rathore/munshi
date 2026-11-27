// POST /api/account/unfreeze: needs the passkey. Two calls:
//   {}           -> {authOptions}  (a challenge only good for unfreezing, 60 s, single use, UV required)
//   {assertion}  -> {frozen: false}, or 401 {error} if the passkey check fails
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { z } from "zod";
import { en } from "@/lib/i18n/en-server";
import { getBank } from "@/server/bank/adapter";
import { fail, readJson } from "@/server/http";
import { loginOptions, rpFromRequest, verifyLogin, WebAuthnResponseSchema } from "@/server/passkey/webauthn";

const Body = z.object({ assertion: WebAuthnResponseSchema.optional() });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const rp = rpFromRequest(req);
  if (!body.assertion) return Response.json({ authOptions: await loginOptions(rp, "unfreeze") });
  const { verified } = await verifyLogin(body.assertion as unknown as AuthenticationResponseJSON, rp, "unfreeze");
  if (!verified) return fail(401, en.account.unfreezeFailed);
  await getBank().setFrozen(false);
  return Response.json({ frozen: false });
}
