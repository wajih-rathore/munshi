// zod mirror of the Intent contract. Every intent from an AI provider or a client passes through it.
// In a half-finished send_money, payee "" and amount 0 mean "not said yet" (the route asks for them).
import { z } from "zod";
import type { Intent } from "@/lib/contracts";
import { parseAmount } from "@/lib/money";

export const IntentSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("balance") }),
  z.object({
    type: z.literal("history"),
    count: z.number().int().min(1).max(50).optional(),
    day: z.enum(["today", "yesterday"]).optional(),
    payee: z.string().max(100).optional(),
  }),
  z.object({ type: z.literal("send_money"), payee: z.string().max(100), amount: z.number().min(0).max(10_000_000) }),
  z.object({ type: z.literal("pay_bill") }),
  z.object({ type: z.literal("scan"), mode: z.enum(["bill", "note", "qr"]) }),
  z.object({ type: z.literal("check_message"), text: z.string().max(2000).optional() }),
  z.object({ type: z.literal("freeze") }),
  z.object({ type: z.literal("repeat") }),
  z.object({ type: z.literal("cancel") }),
  z.object({ type: z.literal("help") }),
  z.object({ type: z.literal("unknown"), reason: z.string().max(200).optional() }),
]) satisfies z.ZodType<Intent>;

export const INTENT_TYPES = IntentSchema.options.map((o) => o.shape.type.value);

/**
 * Untrusted model output -> Intent. Amounts may arrive as spoken text ("five thousand") and are normalised by money.ts;
 * anything that doesn't validate becomes `unknown`.
 */
export function toIntent(raw: unknown): Intent {
  const args = (raw ?? {}) as Record<string, unknown>;
  const fixed =
    args.type === "send_money"
      ? {
          ...args,
          payee: typeof args.payee === "string" ? args.payee : "",
          amount: typeof args.amount === "number" ? args.amount : (parseAmount(String(args.amount ?? "")) ?? 0),
        }
      : args;
  const parsed = IntentSchema.safeParse(fixed);
  return parsed.success ? parsed.data : { type: "unknown", reason: "unclear" };
}
