// POST /api/payments/prepare: -> {paymentIntent, authOptions}. Runs risk rules and raises the guardian request when needed.
// authOptions is always returned, but only status "pending" can be approved now; "awaiting_guardian" becomes approvable
// (same challenge) once the guardian allows; "rejected" (risk: blocked) never. 423 while the account is frozen.
// transfer.payeeId may be a payee id or the spoken name (names.ts); an ambiguous name answers 409 {clarify, candidates}.
import { z } from "zod";
import { en } from "@/lib/i18n/en-server";
import { formatPkr } from "@/lib/money";
import { getBank } from "@/server/bank/adapter";
import { BILLERS } from "@/server/bank/kuickpay";
import { fail, readJson } from "@/server/http";
import { rpFromRequest } from "@/server/passkey/webauthn";
import { preparePayment, resolvePayee, type Draft } from "@/server/payments";

const Amount = z.number().positive().max(10_000_000);
const Lang = z.enum(["en", "ur"]).optional(); // the language of the read-back

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("transfer"), payeeId: z.string().min(1).max(100), amount: Amount, onCall: z.boolean().optional(), lang: Lang }),
  z.object({ kind: z.literal("qr"), qr: z.string().min(1).max(512), amount: Amount.optional(), onCall: z.boolean().optional(), lang: Lang }),
  z.object({
    kind: z.literal("bill"),
    bill: z.object({ biller: z.string().min(1), consumerNumber: z.string().min(1).max(30) }),
    amount: Amount,
    onCall: z.boolean().optional(),
    lang: Lang,
  }),
]);

const samePkr = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100);

async function toDraft(body: z.infer<typeof Body>): Promise<Draft | Response> {
  const bank = getBank();
  switch (body.kind) {
    case "transfer": {
      const found = resolvePayee(body.payeeId, await bank.listPayees());
      if ("payee" in found) return { kind: "transfer", payee: found.payee, amount: body.amount };
      if (!found.candidates.length) return fail(404, en.payment.noPayee(body.payeeId));
      const candidates = found.candidates.map((p) => p.nickname);
      return fail(409, en.payment.which(candidates), { clarify: en.payment.which(candidates), candidates });
    }
    case "bill": {
      const bill = await bank.lookupBill(body.bill.consumerNumber, body.bill.biller);
      if (!bill) return fail(404, en.bill.notFound);
      if (bill.status !== "unpaid") return fail(409, bill.status === "paid" ? en.bill.alreadyPaid : en.bill.blocked);
      if (!samePkr(body.amount, bill.amountDue)) return fail(409, en.bill.amountMismatch(formatPkr(bill.amountDue)), { bill });
      const biller = BILLERS.find((b) => b.mnemonic === bill.biller);
      return {
        kind: "bill",
        amount: bill.amountDue,
        payee: {
          id: `bill:${bill.biller}:${bill.consumerNumber}`,
          nickname: bill.biller,
          accountTitle: (biller?.name ?? bill.biller).toUpperCase(),
          bank: "Kuickpay",
          accountTail: bill.consumerNumber.slice(-4),
          isNew: false,
        },
      };
    }
    case "qr": {
      const qr = await bank.resolveQr(body.qr);
      const ref = qr.iban ?? qr.raastId;
      if (!qr.valid || !ref) return fail(400, en.qr.invalid);
      if (qr.amount && body.amount && !samePkr(qr.amount, body.amount)) return fail(409, en.qr.amountMismatch(formatPkr(qr.amount)));
      const amount = qr.amount ?? body.amount;
      if (!amount) return fail(400, en.qr.needAmount);
      const name = qr.payeeName ?? en.qr.unnamed;
      // A scanned code is treated as a new payee: the risk rules decide how careful to be.
      return {
        kind: "qr",
        amount,
        payee: { id: `qr:${ref}`, nickname: name, accountTitle: name.toUpperCase(), bank: "Raast", accountTail: ref.slice(-4), isNew: true },
      };
    }
  }
}

export async function POST(req: Request) {
  const body = await readJson(req, Body);
  if (body instanceof Response) return body;
  if (await getBank().isFrozen()) return fail(423, en.account.frozen);
  const draft = await toDraft(body);
  if (draft instanceof Response) return draft;
  return Response.json(await preparePayment(draft, body.onCall ?? false, rpFromRequest(req), body.lang));
}
