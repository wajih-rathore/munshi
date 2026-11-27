// Keyless AiProvider: regex/keyword intent parser, canned vision answers for the bundled demo images,
// rules-only scam check (scam-rules.ts). transcribe() throws so /api/stt answers 501.
import { createHash } from "node:crypto";
import type { Intent } from "@/lib/contracts";
import { parseAmount } from "@/lib/money";
import { checkScamRules, looksLikeInstruction, type ScamVerdict } from "@/server/guard/scam-rules";
import demoBills from "../../../public/demo/bills/bills.json";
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

// Roman Urdu and Urdu script (issue #28). (?<!\S) and (?!\S) are word edges that also work for Urdu letters.
const UR_CANCEL = /^(nahi|nahin|نہیں)(?!\S)|(?<!\S)(ruk jao|ruko|رک جاؤ|رکو)(?!\S)/;
const UR_BILL = /(?<!\S)بل(?!\S)/; // Roman "bill" is the English word
const UR_BALANCE = /(?<!\S)(baqaya|baqiya|بقایا|بیلنس|kitne paise|کتنے پیسے)(?!\S)/;
const UR_SEND = /^(.*?)\s*(?:bhej(?:o|\s+do|\s+dein)|send\s+kar(?:o|\s*do|\s*dein)|بھیج(?:و|\s+دو|\s+دیں))$/;
const UR_DROP = new Set(["ko", "کو", "paise", "paisay", "pese", "پیسے"]);

/** "ali khan ko paanch hazaar" or "5000 ali ko" (the verb already cut off) -> payee + amount (0 / "" when not said). */
function sendMoneyUr(rest: string): Intent {
  const words = rest.split(" ").filter((w) => w && !UR_DROP.has(w));
  // The longest run at either end that parses as an amount.
  for (let i = 0; i < words.length; i++) {
    const tail = amountOf(words.slice(i).join(" "));
    if (tail !== null) return { type: "send_money", payee: titleCase(words.slice(0, i).join(" ")), amount: tail };
    const head = amountOf(words.slice(0, words.length - i).join(" "));
    if (head !== null) return { type: "send_money", payee: titleCase(words.slice(words.length - i).join(" ")), amount: head };
  }
  return { type: "send_money", payee: titleCase(words.join(" ")), amount: 0 };
}

/** Deterministic command parser: English, plus the Roman Urdu and Urdu keywords above. Control words first, money last. */
export function parseCommand(raw: string): Intent {
  const text = raw
    .toLowerCase()
    // Keeps Urdu letters, and "." "," only inside numbers ("2.5", "5,000"); drops ؟ ۔ ، and a full stop from ASR.
    .replace(/[^\p{L}\p{M}\p{N}\s.,']|[.,](?!\d)/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^(cancel|stop|no|nope|never ?mind|don'?t|abort)\b/.test(text) || UR_CANCEL.test(text)) return { type: "cancel" };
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
  if (/\b(bill|electricity|lesco|gas|sngpl|water)\b/.test(text) || UR_BILL.test(text)) return { type: "pay_bill" };
  if (/\bbalance\b|\bhow much (money )?(do i have|is (in|left|there))\b|\bmoney (do i have|left)\b/.test(text) || UR_BALANCE.test(text))
    return { type: "balance" };
  if (
    /\b(history|transactions?|statement|payments)\b/.test(text) ||
    /^(what|who|when|how|show|read|tell)\b.*\b(pay|paid|send|sent|spend|spent|received?)\b/.test(text)
  )
    return history(text);
  const sendUr = UR_SEND.exec(text); // before English "send", for "Ali ko 5000 send kar do"
  if (sendUr) return sendMoneyUr(sendUr[1]);
  const send = /\b(send|transfer|give|pay)\b\s*(.*)$/.exec(text);
  if (send) return sendMoney(send[2]);
  return { type: "unknown", reason: "no match" };
}

// The bundled demo bills (public/demo/bills/*.png, truth in bills.json), matched by file name or sha256 of the bytes.
const DEMO_BILL_HASHES: Record<string, string> = {
  e2ed9ac35090fd719095fa9693752f40894160ae6dd4e299189c1449e62c5df4: "A_english.png",
  "01d9c6f079b82cbb5b4238b524167c8785c93496552935c2c0380c8035966a8c": "B_naskh.png",
  f3206cd7a6445dd59087fdf732d2c913598e01dbd1d3c4c34a40b0b5dce9b239: "C_nastaliq.png",
  "8ece05170354776b4035b1572de6aa54544c1392416ddde75ee3c3f3978573e3": "D_iesco.png",
};

export class MockProvider implements AiProvider {
  readonly name = "mock" as const;

  async parseIntent(text: string): Promise<{ intent: Intent }> {
    return { intent: parseCommand(text) };
  }
  async transcribe(): Promise<{ text: string }> {
    throw new Error("Speech-to-text needs GROQ_API_KEY");
  }
  async readImage(imageBase64: string, kind: "bill" | "note", name = ""): Promise<VisionResult> {
    const file = name.replace(/^.*\//, "");
    if (kind === "note") {
      const value = Number(/(\d+)/.exec(file)?.[1]);
      if (NOTE_VALUES.includes(value as never)) return { note: value as (typeof NOTE_VALUES)[number] };
      throw new UnreadableImageError("mock: not a bundled demo note");
    }
    const bytes = Buffer.from(imageBase64.replace(/^data:[^,]*,/, ""), "base64");
    const hash = createHash("sha256").update(bytes).digest("hex");
    const bill = demoBills.find((b) => b.file === file || b.file === DEMO_BILL_HASHES[hash])?.bill;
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
