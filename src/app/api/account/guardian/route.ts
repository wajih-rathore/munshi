// GET /api/account/guardian -> {name, face, phone}: who guards this account (Wajih until changed).
// POST {name, face, phone} -> the saved guardian. phone is a Pakistani mobile (03XXXXXXXXX or +923XXXXXXXXX) or "".
// The number is never logged or put in a bank event.
import { DEFAULT_GUARDIAN, GuardianInputSchema, type Guardian } from "@/lib/guardian";
import { BANK_KEYS } from "@/server/bank/seed";
import { readJson } from "@/server/http";
import { getStore } from "@/server/store/store";

export async function GET() {
  return Response.json((await getStore().get<Guardian>(BANK_KEYS.guardian)) ?? DEFAULT_GUARDIAN);
}

export async function POST(req: Request) {
  const guardian = await readJson(req, GuardianInputSchema);
  if (guardian instanceof Response) return guardian;
  await getStore().set(BANK_KEYS.guardian, guardian);
  return Response.json(guardian);
}
