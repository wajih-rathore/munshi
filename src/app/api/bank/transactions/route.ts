// GET /api/bank/transactions?count=&day=&payee=: history, newest first (BankAdapter.listTransactions).
import { z } from "zod";
import { getBank, quietUnlessVerbi } from "@/server/bank/adapter";
import { readQuery } from "@/server/http";

const Query = z.object({
  count: z.coerce.number().int().min(1).max(100).optional(),
  day: z.enum(["today", "yesterday"]).optional(),
  payee: z.string().max(100).optional(),
});

export async function GET(req: Request) {
  const query = readQuery(req, Query);
  if (query instanceof Response) return query;
  return Response.json(await getBank(quietUnlessVerbi(req)).listTransactions(query));
}
