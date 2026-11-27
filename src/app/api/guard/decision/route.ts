// POST /api/guard/decision: guardian allows or blocks a pending payment.
import { z } from "zod";
import { notImplemented, readJson } from "@/server/http";

const Body = z.object({ intentId: z.string().min(1), decision: z.enum(["allow", "block"]) });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
