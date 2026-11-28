// Payee fuzzy/phonetic matching ("ali" -> Ali Aan, "sagar ko" -> Sagar Mehmood). Returns ranked candidates and a confidence;
// callers ask a question when it is ambiguous, never guess. Pure and isomorphic; unit-tested.
import type { Payee } from "@/lib/contracts";

export type PayeeCandidate = {
  payee: Payee;
  score: number; // 0..1
  /** The bank's account title does not look like the name that was said (e.g. "Zahid" -> MUHAMMAD ZAHID TRADERS):
   *  read the title aloud and warn before paying. */
  titleMismatch: boolean;
};

export type PayeeMatch = {
  /** match: candidates[0] is the payee. ambiguous: ask which of `candidates` (all close). none: no candidates. */
  status: "match" | "ambiguous" | "none";
  candidates: PayeeCandidate[]; // best first
  confidence: number; // 0..1: the match's score; near 0 when ambiguous
};

const MIN_SCORE = 0.6;
const AMBIGUITY_GAP = 0.05; // candidates this close to the best one make the match ambiguous
const PARTIAL = 0.9; // "Ali" for "Ali Aan" is good, but an exact full name beats it

// Spoken honorifics and fillers that never identify a payee.
const STOP = new Set(["mr", "mrs", "ms", "miss", "mister", "dr", "sahib", "sahab", "saab", "sb", "bhai", "ji", "jee",
  "to", "the", "my", "please", "account", "ko"]); // ko (کو): Urdu "to"
const ALIASES: Record<string, string> = { md: "muhammad", mohd: "muhammad", muhd: "muhammad" };
// Words in an account title that mean a business, not the person the user named.
const BUSINESS = new Set(["traders", "trader", "trading", "enterprises", "enterprise", "store", "stores", "shop",
  "mart", "company", "co", "pvt", "private", "ltd", "limited", "corporation", "corp", "industries", "services",
  "agency", "agencies", "brothers", "bros", "sons", "associates", "international", "electronics", "motors"]);

// Urdu script -> Latin letters, so "علی آن" meets "Ali Aan" in the same fuzzy and phonetic match.
const UR_CONSONANTS: Record<string, string> = {
  "ب": "b", "پ": "p", "ت": "t", "ٹ": "t", "ث": "s", "ج": "j", "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ڈ": "d",
  "ذ": "z", "ر": "r", "ڑ": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z", "ط": "t", "ظ": "z",
  "غ": "gh", "ف": "f", "ق": "q", "ک": "k", "ك": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ں": "n",
};
const UR_VOWELS: Record<string, string> = { "ا": "a", "آ": "aa", "ع": "a", "ے": "e", "ئ": "", "ء": "" };

/** One Urdu letter -> [latin, isVowel]. و and ی are vowels after a consonant or at the end of a word (o, i), else
 *  consonants (w, y); a final ہ after a consonant is "a" (مدینہ = madina). */
function urduLetter(c: string, afterConsonant: boolean, end: boolean): [string, boolean] | undefined {
  if (c in UR_VOWELS) return [UR_VOWELS[c], true];
  if ("وؤ".includes(c)) return afterConsonant || end ? ["o", true] : ["w", false];
  if ("یيى".includes(c)) return afterConsonant || end ? ["i", true] : ["y", false];
  if ("ہه".includes(c)) return end && afterConsonant ? ["a", true] : ["h", false];
  return c in UR_CONSONANTS ? [UR_CONSONANTS[c], false] : undefined;
}

/** Urdu drops short vowels, so an "a" goes between two consonants ("ساگر" -> "sagar"); the phonetic key ignores vowels. */
function urduToLatin(text: string): string {
  return text.normalize("NFC").replace(/[\u0600-\u06ff]+/g, (word) => {
    const letters = [...word.replace(/[\u064b-\u065f\u0670]/g, "")]; // optional vowel marks
    let out = "";
    let consonant = false; // the previous letter was a consonant
    letters.forEach((c, i) => {
      if (c === "ھ") return void (out += "h"); // aspiration: بھ = bh
      const letter = urduLetter(c, consonant, i === letters.length - 1);
      if (!letter) return; // digits, punctuation
      out += (!letter[1] && consonant ? "a" : "") + letter[0];
      consonant = !letter[1];
    });
    return out;
  });
}

export function normalizeName(s: string): string[] {
  const tokens = urduToLatin(s)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => ALIASES[t] ?? t);
  const kept = tokens.filter((t) => !STOP.has(t));
  return kept.length ? kept : tokens; // a payee nicknamed just "Bhai" still matches
}

/** Small Soundex-style key tuned for romanised Urdu names: Muhammad/Mohammed, Khan/Kahn, Raza/Rasa, Usman/Osman. */
export function phoneticKey(token: string): string {
  const s = token
    .replace(/[^a-z]/g, "")
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/ph/g, "f")
    .replace(/q/g, "k");
  const code = (c: string) =>
    "bfpv".includes(c) ? "1" : "cgjkqsxz".includes(c) ? "2" : "dt".includes(c) ? "3" : c === "l" ? "4"
      : "mn".includes(c) ? "5" : c === "r" ? "6" : ""; // vowels, h, w, y carry no code
  let key = /^[aeiou]/.test(s) ? "A" : ""; // Usman = Osman
  let prev = "";
  for (const c of s) {
    const d = code(c);
    if (d && d !== prev) key += d;
    if (c !== "h" && c !== "w") prev = d; // as in Soundex, h/w do not separate repeated codes
  }
  return key;
}

function levenshtein(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

function tokenSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const edit = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  // Sounds-alike only counts when the spellings are also close, so "khan" does not match "kim".
  const sounds = edit >= 0.5 && phoneticKey(a) === phoneticKey(b) ? 0.85 : 0;
  const best = Math.max(edit, sounds);
  return best >= 0.7 ? best : 0;
}

/** How well the spoken tokens name this target (a nickname or an account title). */
function scoreTokens(spoken: string[], target: string[]): number {
  if (!target.length) return 0;
  if (spoken.join("") === target.join("")) return 1; // also catches ASR merging "aliaan"
  const used = new Set<number>();
  let sum = 0;
  for (const s of spoken) {
    let best = 0;
    let bestAt = -1;
    target.forEach((t, i) => {
      const sim = tokenSimilarity(s, t);
      if (sim > best) [best, bestAt] = [sim, i];
    });
    if (bestAt < 0) return 0; // a spoken word that names nobody here: "Ali Aan" is not "Ali Qureshi"
    sum += best;
    used.add(bestAt);
  }
  return (sum / spoken.length) * (used.size === target.length ? 1 : PARTIAL);
}

function titleMismatch(spoken: string[], title: string[]): boolean {
  return title.some((t) => BUSINESS.has(t)) || !spoken.every((s) => title.some((t) => tokenSimilarity(s, t) > 0));
}

export function matchPayee(spoken: string, payees: Payee[]): PayeeMatch {
  const words = normalizeName(spoken);
  if (!words.length) return { status: "none", candidates: [], confidence: 0 };
  const ranked = payees
    .map((payee) => {
      const title = normalizeName(payee.accountTitle);
      const score = Math.max(scoreTokens(words, normalizeName(payee.nickname)), scoreTokens(words, title));
      return { payee, score, titleMismatch: titleMismatch(words, title) };
    })
    .filter((c) => c.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return { status: "none", candidates: [], confidence: 0 };

  const top = ranked[0].score;
  const close = ranked.filter((c) => c.score >= top - AMBIGUITY_GAP);
  if (close.length > 1) return { status: "ambiguous", candidates: close, confidence: top - close[1].score };
  return { status: "match", candidates: ranked, confidence: top };
}
