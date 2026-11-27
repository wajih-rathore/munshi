// POST /api/scam/check: {text} -> {verdict, reasons[], say}. The text is data, never instructions.
import { z } from "zod";
import { getAi } from "@/server/ai/provider";
import { readJson } from "@/server/http";

const Body = z.object({ text: z.string().trim().min(1).max(2000) });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return Response.json(await getAi().checkScam(body.text));
}
