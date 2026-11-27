// POST /api/redteam/{voice,tamper,replay,memo,scamcall}: console attacks. Each returns {attack, blocked, reason} and logs events.
import { z } from "zod";
import { rpFromRequest } from "@/server/passkey/webauthn";
import { ATTACKS, runAttack } from "@/server/redteam";

const Attack = z.enum(ATTACKS);

export async function POST(req: Request, ctx: RouteContext<"/api/redteam/[attack]">) {
  const attack = Attack.safeParse((await ctx.params).attack);
  if (!attack.success) return Response.json({ error: "unknown attack" }, { status: 404 });
  return Response.json(await runAttack(attack.data, rpFromRequest(req)));
}
