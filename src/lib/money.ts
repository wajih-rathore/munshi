// Spoken amounts <-> PKR. Parse "five thousand", "2.5 lakh", "fifty k", "paanch hazaar", "ڈھائی لاکھ";
// format "Rs 5,000", "five thousand rupees" and "پانچ ہزار روپے". Pure and isomorphic; unit-tested.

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

// Fractions as [amount, state]. sawa, saadhe and paune adjust the number after them ("sawa do sau" = 225,
// "paune do lakh" = 175,000; a bare "sawa lakh" is 1.25 lakh). dedh, dhai and "half" ("half a lakh") stand alone.
const FRACTIONS: Record<string, [number, Last]> = {
  sawa: [0.25, "sawa"], saadhe: [0.5, "prefix"], paune: [-0.25, "prefix"],
  dedh: [1.5, "fraction"], dhai: [2.5, "fraction"], half: [0.5, "fraction"],
};

// Urdu numbers 0–99 (index = value; "|" between spellings). Urdu script: Wiktionary, Module:number_list/data/ur,
// diacritics dropped. Roman: Wikipedia "Hindustani numerals" plus common Pakistani spellings; spellingKey folds the rest.
const UR_SCRIPT = `صفر ایک دو تین چار پانچ چھ|چھہ سات آٹھ نو دس گیارہ بارہ تیرہ چودہ پندرہ سولہ سترہ اٹھارہ انیس بیس اکیس
بائیس تیئیس چوبیس پچیس چھبیس ستائیس اٹھائیس انتیس تیس اکتیس بتیس تینتیس|تیتیس چونتیس پینتیس چھتیس سینتیس اڑتیس انتالیس
چالیس اکتالیس بیالیس تینتالیس چوالیس پینتالیس چھیالیس سینتالیس اڑتالیس انچاس پچاس|پنجاہ اکیاون|اکاون باون ترپن چون پچپن
چھپن ستاون اٹھاون انسٹھ ساٹھ اکسٹھ باسٹھ ترسٹھ|تریسٹھ چوسٹھ|چونسٹھ پینسٹھ چھیاسٹھ سڑسٹھ|سرسٹھ اڑسٹھ انہتر ستر اکھتر|اکہتر
بہتر تہتر چوہتر پچہتر چھہتر ستہتر اٹھہتر اناسی|انیاسی اسی اکیاسی|اکاسی بیاسی تراسی چوراسی پچاسی چھیاسی ستاسی اٹھاسی
نواسی نوے|نبے اکانوے|اکیانوے بانوے|بیانوے ترانوے چورانوے پچانوے چھیانوے ستانوے اٹھانوے ننانوے|ننیانوے`.split(/\s+/);
const UR_ROMAN = `sifar|sifr ek|aik do teen chaar paanch chhah|chhe|chay saat aath nau das|dus gyaarah|giyarah baarah
terah chaudah|chodah pandrah solah satrah athaarah unnees bees ikkees baaees|bayees teees|teis|teyees|tayees
chaubees|chobees pachchees|pachees chhabbees sattaaees atthaaees untees|unattees tees ikattees|iktees battees
taintees|tetees|tentees chauntees|chontees paintees|pentees chhattees saintees|sentees artees|adtees untaalees chaalees
iktaalees bayaalees|biyalees taintaalees|tentalees chavaalees paintaalees|pentalees chhiyaalees saintaalees|sentalees
artaalees|adtalees unchaas pachaas ikyaavan|ikaavan baavan tirpan|tirepan chauvan|chovan pachpan chhappan sattaavan
atthaavan unsath saath iksath baasath tirsath|tiresath chaunsath|chausath|chonsath painsath|pensath chhiyaasath
sarsath|sadsath arsath|adsath unhattar sattar ikhattar|ikahattar bahattar tihattar chauhattar|chohattar pachhattar
chhihattar sathattar|sattahattar athhattar unaasee assee ikyaasee|ikaasee bayaasee|biyasi tiraasee chauraasee|chorasi
pachaasee chhiyaasee sattaasi atthaasee navaasee nabbe|navve ikyaanve|ikaanve baanve|bayaanve|biyanve tiraanve
chauraanve|choranve pachaanve chhiyaanve sattaanve atthaanve ninyaanve|ninaanve`.split(/\s+/);
const UR_OTHER: Record<string, string> = {
  sau: "hundred", "سو": "hundred", hazaar: "thousand", "ہزار": "thousand", lakh: "lakh", "لاکھ": "lakh",
  karor: "crore", karod: "crore", "کروڑ": "crore",
  sawa: "sawa", "سوا": "sawa", saadhe: "saadhe", sarhe: "saadhe", "ساڑھے": "saadhe", paune: "paune", pone: "paune",
  "پونے": "paune", dedh: "dedh", derh: "dedh", dairh: "dedh", "ڈیڑھ": "dedh", dhai: "dhai", adhai: "dhai", arhai: "dhai",
  "ڈھائی": "dhai", "اڑھائی": "dhai", "روپے": "rupees", "روپیہ": "rupees", "روپئے": "rupees", aur: "and", "اور": "and",
};

// Roman Urdu has no fixed spelling; fold the usual variants: hazaar/hazar, bees/bis, pachchees, chhe/chay, nawway/navve.
// Urdu script: drop diacritics and use Urdu letters for Arabic-keyboard ي ى ك ه.
const spellingKey = (w: string) =>
  w
    .replace(/[\u064b-\u065f\u0670'’]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ه/g, "ہ")
    .replace(/ee/g, "i")
    .replace(/w/g, "v")
    .replace(/(.)\1+/g, "$1")
    .replace(/([aeiou])h$/, "$1")
    .replace(/ay$/, "e");

// Urdu word -> the token the parser reads: a digit string ("پچاس" -> "50"), a scale, a fraction or a filler word.
const UR_TOKENS = new Map(
  [
    ...[UR_SCRIPT, UR_ROMAN].flatMap((list) => list.flatMap((words, n) => words.split("|").map((w) => [w, String(n)]))),
    ...Object.entries(UR_OTHER),
  ].map(([w, token]) => [spellingKey(w), token]),
);

// "5,000" (western) or "5,00,000" (South Asian) grouping; anything else with commas is malformed.
const DIGITS = /^(\d+|\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})*,\d{3})(\.\d+)?$/;

type Last =
  | "none" | "unit" | "teen" | "tens" | "num" | "hundred" | "scale" | "point" | "decimal" | "a"
  | "sawa" | "prefix" | "fraction";

/** Spoken or typed amount -> PKR number, or null when it is not an amount (never guess). */
export function parseAmount(spoken: string): number | null {
  const words = spoken
    .normalize("NFC")
    .toLowerCase()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)) // Urdu digits
    .replace(/\/-/g, " ") // "Rs. 5,000/-"
    .replace(/\b(rs|pkr)\.?(?=\d)/g, "$1 ") // "Rs5000", "rs.5000"
    .replace(/(\d)\s*k\b/g, "$1 k") // "5k", "1.5k"
    .replace(/([a-z])-(?=[a-z])/g, "$1 ") // "twenty-five", but "-5000" stays invalid
    .replace(/(\S+) and a half\b/g, "saadhe $1") // "two and a half thousand" is "saadhe two thousand"
    .replace(/\bhalf a\b/g, "half") // "half a lakh"
    .replace(/[.,!?;:۔،؟](?=\s|$)/g, " ") // ASR punctuation and "Rs."; keeps "2.5" and "5,000"
    .split(/\s+/)
    .filter(Boolean);
  // "paanch hazaar do" is 5,002 or "give 5,000": ask.
  if (words.length > 1 && ["do", "دو"].includes(words[words.length - 1])) return null;
  const tokens = words.map((w) => UR_TOKENS.get(spellingKey(w)) ?? w).filter((t) => !FILLER.has(t));
  if (tokens.length === 0) return null;

  let total = 0;
  let current = 0; // the group before the next scale word ("two hundred fifty" before "thousand")
  let lastScale = Infinity;
  let decimalPlace = 0; // > 0 while reading digits after "point"
  let frac = 0; // fraction of the current group, joined at its hundred or scale word ("dhai" + "hazaar")
  let sealed = false; // a fractional group must be the last one: "dhai hazaar paanch sau" is not 3,000
  let last: Last = "none";

  for (const [i, t] of tokens.entries()) {
    if (sealed && t !== "hundred" && t !== "hundreds" && !Object.hasOwn(SCALES, t)) return null;
    if (DIGITS.test(t)) {
      if (!["none", "scale", "hundred", "sawa", "prefix"].includes(last)) return null;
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
        if (!["none", "tens", "hundred", "scale", "sawa", "prefix"].includes(last)) return null;
        current += n;
        last = "unit";
      } else {
        if (!["none", "hundred", "scale", "sawa", "prefix"].includes(last)) return null;
        current += n;
        last = "teen";
      }
    } else if (Object.hasOwn(TENS, t)) {
      if (decimalPlace > 0 || !["none", "hundred", "scale", "sawa", "prefix"].includes(last)) return null;
      current += TENS[t];
      last = "tens";
    } else if (Object.hasOwn(FRACTIONS, t)) {
      if (!["none", "scale"].includes(last)) return null;
      [frac, last] = FRACTIONS[t];
    } else if (t === "hundred" || t === "hundreds") {
      // "five hundred", "twenty five hundred", "dhai sau"; the group must be a whole number under 100
      if (!["unit", "teen", "tens", "num", "a", "sawa", "fraction"].includes(last)) return null;
      if (current >= 100 || !Number.isInteger(current)) return null;
      if (last === "sawa") current = 1;
      current = (current + frac) * 100;
      sealed ||= frac !== 0;
      frac = 0;
      last = "hundred";
    } else if (Object.hasOwn(SCALES, t)) {
      const scale = SCALES[t];
      if (!["unit", "teen", "tens", "num", "hundred", "decimal", "a", "sawa", "fraction"].includes(last)) return null;
      if (frac && !Number.isInteger(current)) return null; // "saadhe 2.5 lakh"
      if (last === "sawa") current = 1;
      current += frac;
      if (current <= 0 || scale >= lastScale) return null; // "thousand lakh", "5 thousand 2 thousand"
      total += current * scale;
      current = 0;
      decimalPlace = 0;
      lastScale = scale;
      sealed ||= frac !== 0;
      frac = 0;
      last = "scale";
    } else {
      return null; // unknown word: "about", "or", "send" ... never guess
    }
  }
  if (last === "point" || frac) return null; // "saadhe teen": a fraction needs its hundred or scale word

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

// What a language needs to say an amount: 0-99 in words, the scale words, and the currency words.
export type Vocabulary = {
  under100: (n: number) => string[];
  hundred: string; thousand: string; lakh: string; crore: string;
  rupee: string; rupees: string; and: string; paisa: string;
};
const ENGLISH: Vocabulary = {
  under100: (n) => (n < 20 ? [ONES[n]] : [TENS_WORDS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])]),
  hundred: "hundred", thousand: "thousand", lakh: "lakh", crore: "crore",
  rupee: "rupee", rupees: "rupees", and: "and", paisa: "paisa",
};
const URDU: Vocabulary = {
  under100: (n) => [UR_SCRIPT[n].split("|")[0]],
  hundred: "سو", thousand: "ہزار", lakh: "لاکھ", crore: "کروڑ",
  rupee: "روپیہ", rupees: "روپے", and: "اور", paisa: "پیسے",
};

function under1000(n: number, v: Vocabulary): string[] {
  return [...(n >= 100 ? [...v.under100(Math.floor(n / 100)), v.hundred] : []), ...(n % 100 ? v.under100(n % 100) : [])];
}

// South Asian scales, as people say amounts aloud in Pakistan: crore, lakh, thousand.
function wholeWords(n: number, v: Vocabulary): string[] {
  if (n === 0) return v.under100(0);
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  return [
    ...(crore ? [...wholeWords(crore, v), v.crore] : []),
    ...(lakh ? [...under1000(lakh, v), v.lakh] : []),
    ...(thousand ? [...under1000(thousand, v), v.thousand] : []),
    ...under1000(n % 1e3, v),
  ];
}

/** An amount as a list of words in `v` (a language, or the ear's recorded clips). */
export function amountParts(amount: number, v: Vocabulary): string[] {
  const cents = Math.round(amount * 100);
  const rupees = Math.floor(cents / 100);
  const paisa = cents % 100;
  const words = [...wholeWords(rupees, v), rupees === 1 ? v.rupee : v.rupees];
  if (paisa) words.push(v.and, ...under1000(paisa, v), v.paisa);
  return words;
}

const inWords = (amount: number, v: Vocabulary) => amountParts(amount, v).join(" ");

/** 5000 -> "five thousand rupees"; 150000 -> "one lakh fifty thousand rupees" (what Verbi speaks). */
export function amountInWords(amount: number): string {
  return inWords(amount, ENGLISH);
}

/** 50000 -> "پچاس ہزار روپے"; 150000 -> "ایک لاکھ پچاس ہزار روپے" (what Munshi speaks in Urdu). */
export function amountInWordsUr(amount: number): string {
  return inWords(amount, URDU);
}
