// POST /api/redteam/{voice,tamper,replay,memo,scamcall}: console attacks. Each returns {blocked, reason} and logs events.
import { z } from "zod";
import { notImplemented } from "@/server/http";

const Attack = z.enum(["voice", "tamper", "replay", "memo", "scamcall"]);

export async function POST(_req: Request, ctx: RouteContext<"/api/redteam/[attack]">) {
  const attack = Attack.safeParse((await ctx.params).attack);
  if (!attack.success) return Response.json({ error: "unknown attack" }, { status: 404 });
  return notImplemented();
}
