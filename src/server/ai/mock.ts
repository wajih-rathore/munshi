// Keyless AiProvider: regex/keyword intent parser, canned vision answers for the bundled demo images,
// rules-only scam check (scam-rules.ts). transcribe() throws so /api/stt answers 501.
import { createHash } from "node:crypto";
import type { Intent } from "@/lib/contracts";
import { parseAmount } from "@/lib/money";
import { checkScamRules, looksLikeInstruction, type ScamVerdict } from "@/server/guard/scam-rules";
import { toBillInfo, toPaisa } from "@/server/bank/kuickpay";
import { BILLS } from "@/server/bank/seed";
import type { AiProvider, VisionResult } from "./provider";
import { NOTE_VALUES, UnreadableImageError } from "./vision";

const COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const FILLER = /\b(please|now|money|rupees?|rs\.?|pkr|the|of|some)\b/g;

const amountOf = (words: string) => {
  const cleaned = words.replace(FILLER, " ").replace(/\s+/g, " ").trim();
  return cleaned ? parseAmount(cleaned) : null;
};

/** "fifty thousand to bilal ahmed", "ali khan 5000", "to ali 5000" -> payee + amount (0 / "" when not said). */
const titleCase = (name: string) => name.replace(/\s+/g, " ").trim().replace(/\b[a-z]/g, (c) => c.toUpperCase());

function sendMoney(rest: string): Intent {
  const to = /^(.*?)\bto\s+(.+)$/.exec(rest);
  if (to) {
    const [, before, after] = to;
    const amount = amountOf(before);
    if (amount !== null || !before.replace(FILLER, "").trim()) {
      // "send 5000 to ali" or "send money to ali" / "send to ali 5000"
      const tail = amount === null ? splitTrailingAmount(after) : { payee: after, amount };
      return { type: "send_money", payee: titleCase(tail.payee), amount: tail.amount ?? 0 };
    }
  }
  const { payee, amount } = splitTrailingAmount(rest);
  return { type: "send_money", payee: titleCase(payee.replace(FILLER, " ")), amount: amount ?? 0 };
}

/** "ali khan 5000" -> {payee: "ali khan", amount: 5000}; the longest trailing run that parses as an amount wins. */
function splitTrailingAmount(text: string): { payee: string; amount: number | null } {
  const words = text.trim().split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    const amount = amountOf(words.slice(i).join(" "));
    if (amount !== null) return { payee: words.slice(0, i).join(" "), amount };
  }
  return { payee: text, amount: null };
}

function history(text: string): Intent {
  const count = /\blast (\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/.exec(text)?.[1];
  const day = /\b(today|yesterday)\b/.exec(text)?.[1] as "today" | "yesterday" | undefined;
  const payee = /\b(?:to|from|with)\s+([a-z][a-z ]*?)(?:\s+(?:today|yesterday))?$/.exec(text)?.[1];
  return {
    type: "history",
    ...(count && { count: COUNT_WORDS[count] ?? Number(count) }),
    ...(day && { day }),
    ...(payee && { payee }),
  };
}

/** Deterministic English command parser. Order matters: control words first, money last. */
export function parseCommand(raw: string): Intent {
  const text = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s.,']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^(cancel|stop|no|nope|never ?mind|don'?t|abort)\b/.test(text)) return { type: "cancel" };
  if (/\b(repeat|say (that|it) again|pardon|what did you say)\b/.test(text)) return { type: "repeat" };
  if (/\b(help|what can (you|i) (do|say))\b/.test(text)) return { type: "help" };
  if (/\b(freeze|(block|lock) my (card|account))\b/.test(text)) return { type: "freeze" };
  if (/\b(check|read|is) (this|the|a|my) (message|sms|text)\b|\bscam\b/.test(text)) {
    const quoted = raw.split(/:([\s\S]+)/)[1]?.trim();
    return quoted ? { type: "check_message", text: quoted } : { type: "check_message" };
  }
  if (/\bqr\b|\bscan (a |the )?code\b/.test(text)) return { type: "scan", mode: "qr" };
  if (/\b(bank ?note|note|cash)\b/.test(text) && !/\bbill\b/.test(text)) return { type: "scan", mode: "note" };
  if (/\b(scan|read|check) (my |the |a |this )?bill\b/.test(text)) return { type: "scan", mode: "bill" };
  if (/\b(bill|electricity|lesco|gas|sngpl|water)\b/.test(text)) return { type: "pay_bill" };
  if (/\bbalance\b|\bhow much (money )?(do i have|is (in|left|there))\b|\bmoney (do i have|left)\b/.test(text)) return { type: "balance" };
  if (
    /\b(history|transactions?|statement|payments)\b/.test(text) ||
    /^(what|who|when|how|show|read|tell)\b.*\b(pay|paid|send|sent|spend|spent|received?)\b/.test(text)
  )
    return history(text);
  const send = /\b(send|transfer|give|pay)\b\s*(.*)$/.exec(text);
  if (send) return sendMoney(send[2]);
  return { type: "unknown", reason: "no match" };
}

// The bundled demo bills (public/demo/bills/*.png), matched by file name or by sha256 of the image bytes.
const DEMO_BILLS: Record<string, string> = {
  A_english: "04111153456789",
  B_naskh: "11142007654321",
  C_nastaliq: "12153398765432",
  e2ed9ac35090fd719095fa9693752f40894160ae6dd4e299189c1449e62c5df4: "04111153456789",
  "01d9c6f079b82cbb5b4238b524167c8785c93496552935c2c0380c8035966a8c": "11142007654321",
  f3206cd7a6445dd59087fdf732d2c913598e01dbd1d3c4c34a40b0b5dce9b239: "12153398765432",
};

function demoBill(consumerNumber: string | undefined) {
  const r = BILLS.find((b) => b.consumerNumber === consumerNumber);
  if (!r) return null;
  const res = {
    response_Code: "00" as const,
    response_description: "Bill found",
    billing_month: r.billingMonth,
    due_date: r.dueDate,
    amount_within_due_date: toPaisa(r.amountWithinDue),
    amount_after_due_date: toPaisa(r.amountAfterDue),
  };
  return toBillInfo(res, r.mnemonic, r.consumerNumber);
}

export class MockProvider implements AiProvider {
  readonly name = "mock" as const;

  async parseIntent(text: string): Promise<{ intent: Intent }> {
    return { intent: parseCommand(text) };
  }
  async transcribe(): Promise<{ text: string }> {
    throw new Error("Speech-to-text needs GROQ_API_KEY");
  }
  async readImage(imageBase64: string, kind: "bill" | "note", name = ""): Promise<VisionResult> {
    const stem = name.replace(/^.*\//, "").replace(/\.\w+$/, "");
    if (kind === "note") {
      const value = Number(/(\d+)/.exec(stem)?.[1]);
      if (NOTE_VALUES.includes(value as never)) return { note: value as (typeof NOTE_VALUES)[number] };
      throw new UnreadableImageError("mock: not a bundled demo note");
    }
    const bytes = Buffer.from(imageBase64.replace(/^data:[^,]*,/, ""), "base64");
    const hash = createHash("sha256").update(bytes).digest("hex");
    const bill = demoBill(DEMO_BILLS[stem] ?? DEMO_BILLS[hash]);
    if (!bill) throw new UnreadableImageError("mock: not a bundled demo bill");
    return bill;
  }
  async checkScam(text: string): Promise<ScamVerdict> {
    return checkScamRules(text);
  }
  async isInjection(text: string): Promise<boolean> {
    return looksLikeInstruction(text);
  }
}
