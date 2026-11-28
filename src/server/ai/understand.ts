// POST /api/intent core: provider parse -> zod -> deterministic resolution (names.ts, money.ts) -> spoken reply or a question.
// Ambiguity produces a question ("Did you mean Ali Aan or Ali Qureshi?"), never a guess.
import type { Intent, Txn } from "@/lib/contracts";
import { en } from "@/lib/i18n/en-server";
import type { Lang } from "@/lib/i18n/lang";
import { urServer } from "@/lib/i18n/ur-server";
import { amountInWords, amountInWordsUr, parseAmount } from "@/lib/money";
import { getBank } from "@/server/bank/adapter";
import { pkDay } from "@/server/bank/mock-bank";
import { findScamPhrases } from "@/server/guard/scam-rules";
import { resolveName, SCAM_PHRASES_KEY } from "@/server/payments";
import { getStore } from "@/server/store/store";
import { toIntent } from "./intent-schema";
import { getAi, type IntentContext, type IntentResult } from "./provider";

type SendMoney = Extract<Intent, { type: "send_money" }>;

const YES = /^(yes|yeah|yep|haan|ji|correct|right|that one)\b/i;
const SCAM_MEMORY_SECONDS = 600;

/** What the replies are said in: the strings and the amount words. */
type Voice = { t: typeof en; words: (amount: number) => string };
const voice = (lang: Lang): Voice => (lang === "ur" ? { t: urServer, words: amountInWordsUr } : { t: en, words: amountInWords });

export async function understand(text: string, context: IntentContext = {}, lang: Lang = "en"): Promise<IntentResult> {
  const parsed = toIntent((await getAi().parseIntent(text, context)).intent); // provider output is untrusted
  const pending = context.pending?.type === "send_money" ? context.pending : undefined;
  // Anything the parser recognises (cancel, a new command...) replaces the question; otherwise it is the answer to it.
  const answered = Boolean(pending && parsed.type === "unknown");
  const intent = answered ? fill(pending!, text, context.candidates) : parsed;
  if (intent.type === "send_money") await rememberScamPhrases(text);
  return answer(voice(lang), intent, context.candidates, answered);
}

/**
 * Scam phrases in her own payment request ("the bank officer said send it urgently") are a risk input for prepare.
 * Only the matched phrases are kept, never the words; a message she asks us to check is someone else's text.
 */
async function rememberScamPhrases(text: string) {
  const phrases = findScamPhrases(text);
  if (phrases.length) await getStore().set(SCAM_PHRASES_KEY, phrases, { ttlSeconds: SCAM_MEMORY_SECONDS });
}

/** The user answered our question: a name (from the offered candidates) or an amount. */
function fill(pending: SendMoney, text: string, candidates?: string[]): SendMoney {
  if (candidates?.length || !pending.payee) {
    return { ...pending, payee: candidates?.length === 1 && YES.test(text.trim()) ? candidates[0] : text.trim() };
  }
  return { ...pending, amount: parseAmount(text.replace(/\b(rupees?|rs\.?|pkr)\b/gi, " ").trim()) ?? 0 };
}

/** `offered`: names from our last question; `answered`: the text was the answer to it (only those names are in play). */
async function answer({ t, words }: Voice, intent: Intent, offered: string[] = [], answered = false): Promise<IntentResult> {
  switch (intent.type) {
    case "send_money":
      return sendMoney(t, intent, offered, answered);
    // Quiet reads: the Verbi client fetches these itself, and that request is the one the console shows.
    case "balance":
      return { intent, say: t.intent.balance(words((await getBank({ quiet: true }).getSummary()).balance)) };
    case "history": {
      const txns = await getBank({ quiet: true }).listTransactions({ count: intent.count ?? (intent.day ? 10 : 3), day: intent.day, payee: intent.payee });
      return { intent, say: txns.length ? txns.map((x) => sayTxn({ t, words }, x)).join(" ") : t.intent.noHistory };
    }
    case "check_message":
      return intent.text ? { intent, say: (await getAi().checkScam(intent.text)).say } : { intent };
    case "help":
      return { intent, say: t.intent.help };
    case "unknown":
      return { intent, clarify: t.intent.didntCatch };
    default:
      return { intent };
  }
}

async function sendMoney(t: typeof en, intent: SendMoney, offered: string[], answered: boolean): Promise<IntentResult> {
  const said = intent.payee.trim();
  if (!said) return { intent, clarify: t.intent.whoTo };
  const payees = await getBank().listPayees();
  const offeredPayees = payees.filter((p) => offered.includes(p.nickname));
  // Answering "Kamran or Kamran Shah?" with exactly "Kamran" must pick Kamran, even though the names stay close.
  const exact = offeredPayees.find((p) => p.nickname.toLowerCase() === said.toLowerCase());
  const found = exact ? { payee: exact } : resolveName(said, answered && offeredPayees.length ? offeredPayees : payees);
  if ("candidates" in found) {
    if (!found.candidates.length) return { intent: { ...intent, payee: "" }, clarify: `${t.payment.noPayee(said)} ${t.intent.whoTo}` };
    const names = found.candidates.map((p) => p.nickname);
    return { intent, clarify: t.payment.which(names), candidates: names };
  }
  const resolved = { ...intent, payee: found.payee.nickname };
  if (!intent.amount) return { intent: resolved, payeeId: found.payee.id, clarify: t.intent.howMuch(found.payee.nickname) };
  return { intent: resolved, payeeId: found.payee.id };
}

function sayTxn({ t, words }: Voice, x: Txn): string {
  const days = Math.round((Date.parse(pkDay(Date.now())) - Date.parse(pkDay(Date.parse(x.ts)))) / 86_400_000);
  const when = days === 0 ? t.intent.today : days === 1 ? t.intent.yesterday : t.intent.daysAgo(days);
  const amount = words(x.amount);
  const line = x.direction === "out" ? t.intent.sent(amount, x.counterparty, when) : t.intent.received(amount, x.counterparty, when);
  // Outside text is data: memos are quoted, and instruction-like ones get a warning.
  const memo = x.memo ? ` ${t.intent.memo(x.memo)}${x.flaggedMemo ? ` ${t.intent.memoWarning}` : ""}` : "";
  return line + memo;
}
