// Spoken amounts <-> PKR. Parse "five thousand", "2.5 lakh", "fifty k"; format "Rs 5,000" and "five thousand rupees".
// Pure and isomorphic; unit-tested.

const SMALL: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SCALES: Record<string, number> = {
  thousand: 1e3, thousands: 1e3, k: 1e3,
  lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5,
  million: 1e6, millions: 1e6,
  crore: 1e7, crores: 1e7,
};
// Words that carry no amount: currency names (incl. ASR spellings), cheque-style "only", and "and".
const FILLER = new Set(["rs", "pkr", "rupee", "rupees", "rupay", "rupaye", "only", "and"]);

// "5,000" (western) or "5,00,000" (South Asian) grouping; anything else with commas is malformed.
const DIGITS = /^(\d+|\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})*,\d{3})(\.\d+)?$/;

type Last = "none" | "unit" | "teen" | "tens" | "num" | "hundred" | "scale" | "point" | "decimal" | "a";

/** Spoken or typed amount -> PKR number, or null when it is not an amount (never guess). */
export function parseAmount(spoken: string): number | null {
  const tokens = spoken
    .toLowerCase()
    .replace(/\/-/g, " ") // "Rs. 5,000/-"
    .replace(/\b(rs|pkr)\.?(?=\d)/g, "$1 ") // "Rs5000", "rs.5000"
    .replace(/(\d)\s*k\b/g, "$1 k") // "5k", "1.5k"
    .replace(/([a-z])-(?=[a-z])/g, "$1 ") // "twenty-five", but "-5000" stays invalid
    .replace(/[.,!?;:](?=\s|$)/g, " ") // ASR punctuation and "Rs."; keeps "2.5" and "5,000"
    .split(/\s+/)
    .filter((t) => t && !FILLER.has(t));
  if (tokens.length === 0) return null;

  let total = 0;
  let current = 0; // the group before the next scale word ("two hundred fifty" before "thousand")
  let lastScale = Infinity;
  let decimalPlace = 0; // > 0 while reading digits after "point"
  let last: Last = "none";

  for (const [i, t] of tokens.entries()) {
    if (DIGITS.test(t)) {
      if (!["none", "scale", "hundred"].includes(last)) return null;
      current += Number(t.replace(/,/g, ""));
      last = "num";
    } else if (t === "a") {
      // only "a thousand", "a lakh", "a hundred"
      const next = tokens[i + 1];
      if (last !== "none" || !(next === "hundred" || Object.hasOwn(SCALES, next ?? ""))) return null;
      current = 1;
      last = "a";
    } else if (t === "point") {
      if (!["unit", "teen", "tens", "num"].includes(last) || !Number.isInteger(current)) return null;
      decimalPlace = 1;
      last = "point";
    } else if (Object.hasOwn(SMALL, t)) {
      const n = SMALL[t];
      if (decimalPlace > 0) {
        if (n > 9) return null;
        current += n / 10 ** decimalPlace++;
        last = "decimal";
      } else if (n < 10 && n > 0) {
        if (!["none", "tens", "hundred", "scale"].includes(last)) return null;
        current += n;
        last = "unit";
      } else {
        if (!["none", "hundred", "scale"].includes(last)) return null;
        current += n;
        last = "teen";
      }
    } else if (Object.hasOwn(TENS, t)) {
      if (decimalPlace > 0 || !["none", "hundred", "scale"].includes(last)) return null;
      current += TENS[t];
      last = "tens";
    } else if (t === "hundred" || t === "hundreds") {
      // "five hundred", "twenty five hundred"; the group must be a whole number under 100
      if (!["unit", "teen", "tens", "num", "a"].includes(last) || current >= 100 || !Number.isInteger(current))
        return null;
      current *= 100;
      last = "hundred";
    } else if (Object.hasOwn(SCALES, t)) {
      const scale = SCALES[t];
      if (!["unit", "teen", "tens", "num", "hundred", "decimal", "a"].includes(last)) return null;
      if (current <= 0 || scale >= lastScale) return null; // "thousand lakh", "5 thousand 2 thousand"
      total += current * scale;
      current = 0;
      decimalPlace = 0;
      lastScale = scale;
      last = "scale";
    } else {
      return null; // unknown word: "about", "or", "send" ... never guess
    }
  }
  if (last === "point") return null;

  const amount = total + current;
  const rounded = Math.round(amount);
  // Whole rupees only; the epsilon absorbs float error in 2.3 * 100000.
  if (Math.abs(amount - rounded) > 1e-6 || rounded <= 0 || !Number.isSafeInteger(rounded)) return null;
  return rounded;
}

/** 5000 -> "Rs 5,000" (display). Western grouping, like bank screens; paisa only when present. */
export function formatPkr(amount: number): string {
  const fraction = Number.isInteger(amount) ? 0 : 2;
  return `Rs ${amount.toLocaleString("en-US", { minimumFractionDigits: fraction, maximumFractionDigits: fraction })}`;
}

const ONES = Object.keys(SMALL); // index = value, 0..19
const TENS_WORDS = ["", "", ...Object.keys(TENS)];

function under1000(n: number): string[] {
  const words: string[] = [];
  if (n >= 100) words.push(ONES[Math.floor(n / 100)], "hundred");
  const rest = n % 100;
  if (rest >= 20) words.push(TENS_WORDS[Math.floor(rest / 10)], ...(rest % 10 ? [ONES[rest % 10]] : []));
  else if (rest > 0) words.push(ONES[rest]);
  return words;
}

// South Asian scales, as people say amounts aloud in Pakistan: crore, lakh, thousand.
function wholeWords(n: number): string[] {
  if (n === 0) return ["zero"];
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  return [
    ...(crore ? [...wholeWords(crore), "crore"] : []),
    ...(lakh ? [...under1000(lakh), "lakh"] : []),
    ...(thousand ? [...under1000(thousand), "thousand"] : []),
    ...under1000(n % 1e3),
  ];
}

/** 5000 -> "five thousand rupees"; 150000 -> "one lakh fifty thousand rupees" (what Verbi speaks). */
export function amountInWords(amount: number): string {
  const cents = Math.round(amount * 100);
  const rupees = Math.floor(cents / 100);
  const paisa = cents % 100;
  const words = [...wholeWords(rupees), rupees === 1 ? "rupee" : "rupees"];
  if (paisa) words.push("and", ...under1000(paisa), "paisa");
  return words.join(" ");
}
