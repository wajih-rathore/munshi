// Urdu numerals 1–99, sources (read 2026-11-27):
// - Urdu script: Wiktionary, Module:number_list/data/ur (https://en.wiktionary.org/wiki/Module:number_list/data/ur),
//   diacritics dropped. Fractions: the Wiktionary entries ساڑھے, پونے, ڈیڑھ, ڈھائی, اڑھائی.
// - Which word is which number: Wikipedia, "Hindustani numerals" (https://en.wikipedia.org/wiki/Hindustani_numerals).
//   The Roman spellings below are the usual Pakistani ones (aa/ee, w, -ay endings), not Wikipedia's IAST.
import { describe, expect, it } from "vitest";
import { amountInWords, amountInWordsUr, formatPkr, parseAmount } from "./money";

describe("parseAmount", () => {
  it.each([
    // digits
    ["5000", 5000],
    ["5,000", 5000],
    ["Rs 5000", 5000],
    ["Rs. 5,000/-", 5000],
    ["rs.5000", 5000],
    ["Rs5000", 5000],
    ["PKR 12,500", 12500],
    ["5000.00", 5000],
    ["1,234,567", 1234567],
    ["1,50,000", 150000], // South Asian grouping
    ["5,00,000", 500000],
    // words
    ["five thousand", 5000],
    ["Five Thousand", 5000],
    ["two thousand five hundred", 2500],
    ["twenty five hundred", 2500],
    ["twenty-five hundred", 2500],
    ["fifty thousand", 50000],
    ["one hundred and fifty", 150],
    ["five thousand and fifty", 5050],
    ["a thousand", 1000],
    ["a hundred thousand", 100000],
    ["five hundred thousand", 500000],
    ["eighty four thousand three hundred fifty", 84350],
    ["one lakh", 100000],
    ["a lakh", 100000],
    ["1 lac", 100000],
    ["two lakhs", 200000],
    ["one lakh fifty thousand", 150000],
    ["two point five lakh", 250000],
    ["one point two five crore", 12500000],
    ["2.5 lakh", 250000],
    ["2.3 lakh", 230000], // float error absorbed
    ["1.5 crore", 15000000],
    ["one million", 1000000],
    ["fifty k", 50000],
    ["5k", 5000],
    ["5 K", 5000],
    ["1.5k", 1500],
    // ASR quirks
    ["five thousand rupees", 5000],
    ["5 thousand", 5000],
    ["5 thousand rupees.", 5000],
    ["rupees five thousand only", 5000],
    ["five thousand rupay", 5000],
    ["2 lakh 50 thousand", 250000],
    ["5 thousand 500", 5500],
    ["Fifty thousand!", 50000],
  ])("%s -> %d", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each([
    "",
    "   ",
    "hello",
    "rupees",
    "thousand", // no number before the scale
    "lakh",
    "0",
    "zero",
    "-5000",
    "minus five thousand",
    "2.5", // fractional rupees
    "two point five",
    "5,000.50",
    "5,00", // malformed grouping
    "50,00,0",
    "5000 6000", // two amounts
    "five thousand or six thousand",
    "about five thousand",
    "five six",
    "fifty sixty",
    "thousand lakh",
    "five thousand two thousand", // scales must go down
    "one thousand one lakh",
    "five hundred hundred",
    "two point", // dangling point
    "point five lakh",
    "5 kg",
    "0300-1234567", // a phone number is not an amount
    "send five thousand to Ali", // whole string must be an amount
    "constructor", // prototype keys are not number words
    "99999999999999999999",
  ])("%j -> null", (input) => {
    expect(parseAmount(input)).toBeNull();
  });
});

describe("formatPkr", () => {
  it.each([
    [5000, "Rs 5,000"],
    [84350, "Rs 84,350"],
    [150000, "Rs 150,000"], // western grouping, as bank screens show
    [1234567, "Rs 1,234,567"],
    [0, "Rs 0"],
    [99.5, "Rs 99.50"],
  ])("%d -> %s", (amount, expected) => {
    expect(formatPkr(amount)).toBe(expected);
  });
});

describe("amountInWords", () => {
  it.each([
    [0, "zero rupees"],
    [1, "one rupee"],
    [15, "fifteen rupees"],
    [100, "one hundred rupees"],
    [1200, "one thousand two hundred rupees"],
    [5000, "five thousand rupees"],
    [2500, "two thousand five hundred rupees"],
    [84350, "eighty four thousand three hundred fifty rupees"],
    [100000, "one lakh rupees"],
    [150000, "one lakh fifty thousand rupees"],
    [250000, "two lakh fifty thousand rupees"],
    [1234567, "twelve lakh thirty four thousand five hundred sixty seven rupees"],
    [15000000, "one crore fifty lakh rupees"],
    [1000000000, "one hundred crore rupees"],
    [99.5, "ninety nine rupees and fifty paisa"],
    [1.999, "two rupees"], // rounds to the paisa first
  ])("%d -> %s", (amount, expected) => {
    expect(amountInWords(amount)).toBe(expected);
  });

  it("round-trips through parseAmount", () => {
    for (const n of [1, 15, 999, 5000, 84350, 150000, 1234567, 15000000]) {
      expect(parseAmount(amountInWords(n))).toBe(n);
    }
  });
});

// [value, Urdu script, Roman Urdu]
const URDU_1_TO_99: [number, string, string][] = [
  [1, "ایک", "aik"], [2, "دو", "do"], [3, "تین", "teen"], [4, "چار", "chaar"],
  [5, "پانچ", "paanch"], [6, "چھ", "chhe"], [7, "سات", "saat"], [8, "آٹھ", "aath"],
  [9, "نو", "nau"], [10, "دس", "das"], [11, "گیارہ", "gyarah"], [12, "بارہ", "barah"],
  [13, "تیرہ", "terah"], [14, "چودہ", "chodah"], [15, "پندرہ", "pandrah"], [16, "سولہ", "solah"],
  [17, "سترہ", "satrah"], [18, "اٹھارہ", "atharah"], [19, "انیس", "unees"], [20, "بیس", "bees"],
  [21, "اکیس", "ikkees"], [22, "بائیس", "bais"], [23, "تیئیس", "teis"], [24, "چوبیس", "chaubees"],
  [25, "پچیس", "pachees"], [26, "چھبیس", "chhabbees"], [27, "ستائیس", "sattaees"], [28, "اٹھائیس", "athaees"],
  [29, "انتیس", "untees"], [30, "تیس", "tees"], [31, "اکتیس", "iktees"], [32, "بتیس", "battees"],
  [33, "تینتیس", "taintees"], [34, "چونتیس", "chauntees"], [35, "پینتیس", "paintees"], [36, "چھتیس", "chhattees"],
  [37, "سینتیس", "saintees"], [38, "اڑتیس", "artees"], [39, "انتالیس", "untalees"], [40, "چالیس", "chalees"],
  [41, "اکتالیس", "iktalees"], [42, "بیالیس", "bayalees"], [43, "تینتالیس", "taintalees"], [44, "چوالیس", "chawalees"],
  [45, "پینتالیس", "paintalees"], [46, "چھیالیس", "chhiyalees"], [47, "سینتالیس", "saintalees"], [48, "اڑتالیس", "artalees"],
  [49, "انچاس", "unchas"], [50, "پچاس", "pachas"], [51, "اکیاون", "ikyawan"], [52, "باون", "bawan"],
  [53, "ترپن", "tirpan"], [54, "چون", "chauwan"], [55, "پچپن", "pachpan"], [56, "چھپن", "chhappan"],
  [57, "ستاون", "sattawan"], [58, "اٹھاون", "athawan"], [59, "انسٹھ", "unsath"], [60, "ساٹھ", "saath"],
  [61, "اکسٹھ", "iksath"], [62, "باسٹھ", "basath"], [63, "ترسٹھ", "tirsath"], [64, "چوسٹھ", "chaunsath"],
  [65, "پینسٹھ", "painsath"], [66, "چھیاسٹھ", "chhiyasath"], [67, "سڑسٹھ", "sarsath"], [68, "اڑسٹھ", "arsath"],
  [69, "انہتر", "unhattar"], [70, "ستر", "sattar"], [71, "اکھتر", "ikhattar"], [72, "بہتر", "bahattar"],
  [73, "تہتر", "tihattar"], [74, "چوہتر", "chauhattar"], [75, "پچہتر", "pachhattar"], [76, "چھہتر", "chhihattar"],
  [77, "ستہتر", "sathattar"], [78, "اٹھہتر", "athhattar"], [79, "اناسی", "unasi"], [80, "اسی", "assi"],
  [81, "اکیاسی", "ikyasi"], [82, "بیاسی", "bayasi"], [83, "تراسی", "tirasi"], [84, "چوراسی", "chaurasi"],
  [85, "پچاسی", "pachasi"], [86, "چھیاسی", "chhiyasi"], [87, "ستاسی", "sattasi"], [88, "اٹھاسی", "athasi"],
  [89, "نواسی", "nawasi"], [90, "نوے", "nawway"], [91, "اکانوے", "ikyanway"], [92, "بانوے", "banway"],
  [93, "ترانوے", "tiranway"], [94, "چورانوے", "chauranway"], [95, "پچانوے", "pachanway"], [96, "چھیانوے", "chhiyanway"],
  [97, "ستانوے", "sattanway"], [98, "اٹھانوے", "athanway"], [99, "ننانوے", "ninanway"],
];

describe("parseAmount in Urdu", () => {
  it.each(URDU_1_TO_99.flatMap(([n, script, roman]) => [[script, n], [roman, n]] as const))("%s -> %d", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each([
    // other spellings of the same words
    ["paanch hazaar", 5000],
    ["panch hazar", 5000],
    ["Paanch Hazaar", 5000],
    ["pachaas hazaar", 50000],
    ["pachas hazar", 50000],
    ["dus hazaar", 10000],
    ["ek lakh", 100000],
    ["chay sau", 600],
    ["chha sau", 600],
    ["bis", 20],
    ["pachchees", 25],
    ["pachis", 25],
    ["unnees", 19],
    ["unattees", 29],
    ["ikattees", 31],
    ["navve", 90],
    ["nabbe", 90],
    ["ba'anve", 92],
    ["ninyaanve", 99],
    ["gyara", 11],
    ["baara", 12],
    ["چھہ", 6],
    ["پنجاہ", 50],
    ["اکہتر", 71],
    ["تين", 3], // Arabic-keyboard yeh
    ["پَچاس", 50], // with diacritics
    // scales
    ["paanch sau", 500],
    ["pachees sau", 2500],
    ["پچیس سو", 2500],
    ["ek crore", 10000000],
    ["ek karor", 10000000],
    ["دو کروڑ", 20000000],
    ["تین لاکھ", 300000],
    ["ek lakh pachaas hazaar", 150000],
    ["ek lakh aur pachaas hazaar", 150000],
    ["chaurasi hazaar teen sau pachaas", 84350],
    ["چوراسی ہزار تین سو پچاس روپے", 84350],
    ["پچاس ہزار روپے۔", 50000],
    ["ek sau do rupay", 102], // "do" before "rupay" is a number
    // digits mixed with words, Urdu digits
    ["5 hazaar", 5000],
    ["2 lakh 50 hazaar", 250000],
    ["۵ ہزار", 5000],
    ["۵۰۰۰", 5000],
    ["۸۴,۳۵۰", 84350],
    ["Rs ۵۰۰۰", 5000],
    // fractions
    ["dhai hazaar", 2500],
    ["dhaai hazaar", 2500],
    ["ڈھائی ہزار", 2500],
    ["adhai hazaar", 2500],
    ["اڑھائی لاکھ", 250000],
    ["dedh lakh", 150000],
    ["ڈیڑھ لاکھ", 150000],
    ["derh sau", 150],
    ["sawa do sau", 225],
    ["سوا دو سو", 225],
    ["sawa lakh", 125000],
    ["sava sau", 125],
    ["sawa 2 lakh", 225000],
    ["saadhe teen hazaar", 3500],
    ["ساڑھے تین ہزار", 3500],
    ["sarhay teen hazaar", 3500],
    ["saadhe 3 hazaar", 3500],
    ["paune do lakh", 175000],
    ["پونے دو لاکھ", 175000],
    ["paune paanch sau", 475],
    ["ek lakh dhai hazaar", 102500],
    ["paanch hazaar dhai sau", 5250],
    // English fractions
    ["two and a half thousand", 2500],
    ["one and a half lakh", 150000],
    ["1 and a half lakh", 150000],
    ["half a lakh", 50000],
    ["half a million", 500000],
  ])("%s -> %j", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each([
    "hazaar", // no number before the scale, like "thousand"
    "sau",
    "صفر",
    "dhai", // 2.5 rupees
    "saadhe teen",
    "sawa",
    "paune sau", // only a bare sawa means "one and a quarter"
    "saadhe hazaar",
    "dhai hazaar paanch sau", // a fraction ends the amount: 3,000, or a correction?
    "dedh lakh pachaas hazaar",
    "dhai dhai hazaar",
    "ek sawa lakh",
    "saadhe 2.5 lakh",
    "paanch hazaar do", // 5,002, or "give 5,000"
    "پانچ ہزار دو",
    "bees pachees hazaar", // a range
    "paanch chhe",
    "paanch ya chhe hazaar",
    "taqreeban paanch hazaar",
    "do hazaar teen hazaar",
    "lakh hazaar",
    "half of ten thousand", // no arithmetic
    "half",
    "twenty five and a half thousand",
    "kuch bhi nahi",
    "پیسے",
  ])("%j -> null", (input) => {
    expect(parseAmount(input)).toBeNull();
  });

  it("does not shadow English number words", () => {
    for (let n = 1; n < 100; n++) expect(parseAmount(amountInWords(n))).toBe(n);
  });
});

describe("amountInWordsUr", () => {
  it.each([
    [0, "صفر روپے"],
    [1, "ایک روپیہ"],
    [6, "چھ روپے"],
    [100, "ایک سو روپے"],
    [2500, "دو ہزار پانچ سو روپے"],
    [50000, "پچاس ہزار روپے"],
    [84350, "چوراسی ہزار تین سو پچاس روپے"],
    [150000, "ایک لاکھ پچاس ہزار روپے"],
    [1234567, "بارہ لاکھ چونتیس ہزار پانچ سو سڑسٹھ روپے"],
    [15000000, "ایک کروڑ پچاس لاکھ روپے"],
    [99.5, "ننانوے روپے اور پچاس پیسے"],
  ])("%d -> %s", (amount, expected) => {
    expect(amountInWordsUr(amount)).toBe(expected);
  });

  it("round-trips through parseAmount from 1 to 10,000,000", () => {
    for (let n = 1; n < 1e7; n += n < 1000 ? 1 : 997) expect(parseAmount(amountInWordsUr(n))).toBe(n);
    expect(parseAmount(amountInWordsUr(1e7))).toBe(1e7);
  });
});
