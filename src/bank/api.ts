// The host app's tiny bank client: the docs/07 GET routes, validated, with the demo fixtures as fallback
// so the screens work while the server is down or still being built.
import { z } from "zod";
import type { Payee, Txn } from "@/lib/contracts";
import { DEFAULT_GUARDIAN, GuardianSchema } from "@/lib/guardian";
import { FIXTURES } from "./fixtures";

const Summary = z.object({ holderName: z.string(), accountTail: z.string(), balance: z.number(), currency: z.literal("PKR") });
export type Summary = z.infer<typeof Summary>;

const TxnSchema: z.ZodType<Txn> = z.object({
  id: z.string(),
  ts: z.string(),
  direction: z.enum(["in", "out"]),
  amount: z.number(),
  counterparty: z.string(),
  memo: z.string().optional(),
  flaggedMemo: z.boolean().optional(),
});

const PayeeSchema: z.ZodType<Payee> = z.object({
  id: z.string(),
  nickname: z.string(),
  accountTitle: z.string(),
  bank: z.string(),
  accountTail: z.string(),
  isNew: z.boolean(),
});

export type BankData = { summary: Summary; transactions: Txn[]; payees: Payee[] };

/** GET `path`; any failure (network, non-2xx, unexpected shape) returns `fallback`. */
export async function getJson<T>(path: string, schema: z.ZodType<T, unknown>, fallback: T): Promise<T> {
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) return fallback;
    const parsed = schema.safeParse(await res.json());
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

/** The guardian set in the family card; the demo guardian when the server is unreachable. */
export const loadGuardian = () => getJson("/api/account/guardian", GuardianSchema, DEFAULT_GUARDIAN);

/** Balance, history (newest first) and payees, each falling back to the fixtures on its own. */
export async function loadBank(): Promise<BankData> {
  const [summary, transactions, payees] = await Promise.all([
    getJson("/api/bank/summary", Summary, FIXTURES.summary),
    getJson("/api/bank/transactions", z.array(TxnSchema), FIXTURES.transactions),
    getJson("/api/bank/payees", z.array(PayeeSchema), FIXTURES.payees),
  ]);
  return { summary, transactions, payees };
}
