// POST /api/bills/inquiry: {consumerNumber} or {billText} -> BillInfo & {status} (Kuickpay BillInquiryV3-shaped mock).
// billText is on-device OCR of a bill: we only pull digit runs out of it and look them up.
import { z } from "zod";
import { en } from "@/lib/i18n/en-server";
import { getBank } from "@/server/bank/adapter";
import { fail, readJson } from "@/server/http";

const Body = z.union([
  z.object({ consumerNumber: z.string().regex(/^\d{6,20}$/), biller: z.string().min(1).max(20).optional() }),
  z.object({ billText: z.string().min(1).max(5000) }),
]);

/** Digit runs that may contain spaces or dashes ("04 11115 3456789"), longest first, as consumer-number candidates. */
function consumerNumbersIn(text: string): string[] {
  const runs = (text.match(/\d[\d -]{4,28}\d/g) ?? []).map((r) => r.replace(/\D/g, "")).filter((d) => d.length >= 6 && d.length <= 20);
  return [...new Set(runs)].sort((a, b) => b.length - a.length).slice(0, 5);
}

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  const bank = getBank();
  if ("consumerNumber" in body) {
    const bill = await bank.lookupBill(body.consumerNumber, body.biller);
    return bill ? Response.json(bill) : fail(404, en.bill.notFound);
  }
  const numbers = consumerNumbersIn(body.billText);
  for (const n of numbers) {
    const bill = await bank.lookupBill(n);
    if (bill) return Response.json(bill);
  }
  return fail(404, numbers.length ? en.bill.notFound : en.bill.noNumber);
}
