// GET /api/bank/payees: saved payees (BankAdapter.listPayees).
import { getBank } from "@/server/bank/adapter";

export async function GET() {
  return Response.json(await getBank().listPayees());
}
