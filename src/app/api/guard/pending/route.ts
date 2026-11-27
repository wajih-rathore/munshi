// GET /api/guard/pending: payment intents awaiting the guardian (Family Guard, C1).
import { pendingForGuardian } from "@/server/payments";

export async function GET() {
  return Response.json({ pending: await pendingForGuardian() });
}
