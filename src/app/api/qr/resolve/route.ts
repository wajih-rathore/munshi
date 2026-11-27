// POST /api/qr/resolve: {payload} -> QrInfo (BankAdapter.resolveQr).
import { z } from "zod";
import { notImplemented, readJson } from "@/server/http";

const Body = z.object({ payload: z.string().min(1).max(512) });

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
