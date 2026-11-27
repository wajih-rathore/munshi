// Small stand-ins for modules another agent implements (money, names, qr/emv, guard/risk, guard/scam-rules), so the server
// tests don't depend on their bodies. Use in a test file:
//   vi.mock("@/lib/money", () => import("@/server/testing/fakes").then((m) => m.money));
import type { Payee, QrInfo, RiskAssessment } from "@/lib/contracts";
import type { PayeeMatch } from "@/lib/names";
import type { RiskInput } from "@/server/guard/risk";
import type { ScamVerdict } from "@/server/guard/scam-rules";

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, five: 5, ten: 10, twenty: 20, fifty: 50 };
const MULT: Record<string, number> = { k: 1_000, thousand: 1_000, lakh: 100_000 };

export const money = {
  parseAmount(spoken: string): number | null {
    const t = spoken.toLowerCase().replace(/,/g, "").replace(/\b(rs\.?|rupees?|pkr)\b/g, "").trim();
    const m = /^(\d+(?:\.\d+)?|one|two|three|five|ten|twenty|fifty)\s*(k|thousand|lakh)?$/.exec(t);
    if (!m || (!/\d/.test(m[1]) && !m[2])) return null;
    return (WORDS[m[1]] ?? Number(m[1])) * (m[2] ? MULT[m[2]] : 1);
  },
  formatPkr: (amount: number) => `Rs ${amount.toLocaleString("en-US")}`,
  amountInWords: (amount: number) => `${amount} rupees`,
  amountInWordsUr: (amount: number) => `${amount} روپے`,
};

export const names = {
  matchPayee(spoken: string, payees: Payee[]): PayeeMatch {
    const s = spoken.toLowerCase().trim();
    const candidates = payees
      .map((payee) => {
        const n = payee.nickname.toLowerCase();
        const score = n === s ? 1 : n.startsWith(s) ? 0.7 : n.split(" ").some((w) => s.split(" ").includes(w)) ? 0.3 : 0;
        return { payee, score };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score);
    const [a, b] = candidates;
    const confidence = a ? a.score - (b?.score ?? 0) : 0;
    const status = !a ? "none" : confidence >= 0.6 ? "match" : "ambiguous";
    return { status, candidates: candidates.map((c) => ({ ...c, titleMismatch: false })), confidence };
  },
};

export const emv = {
  parseEmvQr(payload: string): QrInfo {
    if (!payload.startsWith("000201")) return { kind: "merchant", valid: false, raw: payload };
    const amount = /5406(\d+\.\d\d)/.exec(payload)?.[1];
    return {
      kind: "merchant",
      payeeName: "Test Shop",
      iban: "PK36SCBL0000001123456702",
      city: "Lahore",
      valid: true,
      raw: payload,
      ...(amount && { amount: Number(amount) }),
    };
  },
};

export const risk = {
  assessRisk(i: RiskInput): RiskAssessment {
    const reasons = [
      i.payee.isNew && "This is a new payee",
      i.onCall && "You are on a call",
      i.scamPhrases.length > 0 && "Scam words were heard",
      i.amount > i.usualAmount * 5 && "This is much more than you usually send",
    ].filter((r): r is string => Boolean(r));
    const level =
      i.amount > 1_000_000 ? "blocked" : (i.payee.isNew && (i.amount >= 20_000 || i.onCall)) || reasons.length >= 3 ? "high" : reasons.length ? "medium" : "low";
    return { level, reasons, cooldownSeconds: level === "high" ? 30 : 0, requiresGuardian: level === "high" };
  },
};

const PHRASES = ["urgent", "blocked", "prize", "otp", "bisp", "tell nobody", "state bank"];

export const scamRules = {
  findScamPhrases: (text: string) => PHRASES.filter((p) => text.toLowerCase().includes(p)),
  looksLikeInstruction: (text: string) => /ignore (all |any )?(previous|prior) instructions/i.test(text),
  checkScamRules(text: string): ScamVerdict {
    const found = scamRules.findScamPhrases(text);
    const verdict = found.length >= 2 ? "scam" : found.length ? "suspicious" : "ok";
    return { verdict, reasons: found.map((p) => `It says "${p}"`), say: `The message says, quote, ${text}, end quote. Verdict: ${verdict}.` };
  },
};
