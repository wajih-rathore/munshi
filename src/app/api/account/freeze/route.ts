// POST /api/account/freeze: stop all payments now -> {frozen: true}. No passkey needed: freezing is always safe.
import { getBank } from "@/server/bank/adapter";

export async function POST() {
  await getBank().setFrozen(true);
  return Response.json({ frozen: true });
}
