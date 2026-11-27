// POST /api/qr/resolve: {payload} -> QrInfo (BankAdapter.resolveQr). Invalid codes come back with valid: false.
import { z } from "zod";
import { getBank } from "@/server/bank/adapter";
import { readJson } from "@/server/http";

const Body = z.object({ payload: z.string().min(1).max(512) });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return Response.json(await getBank().resolveQr(body.payload));
}
