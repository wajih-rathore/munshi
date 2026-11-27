// GET /api/bank/summary: balance and holder (BankAdapter.getSummary). Also used by the A1 host app.
import { getBank, quietUnlessVerbi } from "@/server/bank/adapter";

export async function GET(req: Request) {
  return Response.json(await getBank(quietUnlessVerbi(req)).getSummary());
}
