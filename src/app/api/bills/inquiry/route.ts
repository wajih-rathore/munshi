// POST /api/bills/inquiry: {consumerNumber} or {billText} -> BillInfo (Kuickpay BillInquiryV3-shaped mock).
import { z } from "zod";
import { notImplemented, readJson } from "@/server/http";

const Body = z.union([
  z.object({ consumerNumber: z.string().regex(/^\d{6,20}$/) }),
  z.object({ billText: z.string().min(1).max(5000) }),
]);

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  return notImplemented();
}
