// POST /api/demo/reset: wipe the store and reseed (server/bank/seed.ts). Keeps the enrolled passkey and the event counter.
import { seed } from "@/server/bank/seed";
import { getStore } from "@/server/store/store";

export async function POST() {
  await seed(getStore());
  return Response.json({ ok: true });
}
