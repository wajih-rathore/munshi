import { describe, expect, it } from "vitest";
import { amountInWords, formatPkr, parseAmount } from "./money";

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
