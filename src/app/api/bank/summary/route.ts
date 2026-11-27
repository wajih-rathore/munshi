// GET /api/bank/summary: balance and holder (BankAdapter.getSummary). Also used by the A1 host app.
import { getBank } from "@/server/bank/adapter";

export async function GET() {
  return Response.json(await getBank().getSummary());
}
