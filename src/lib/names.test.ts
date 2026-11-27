import { describe, expect, it } from "vitest";
import type { Payee } from "@/lib/contracts";
import { PAYEES as SEED } from "@/server/bank/seed";
import { matchPayee, normalizeName, phoneticKey } from "./names";

const payee = (id: string, nickname: string, accountTitle: string, isNew = false): Payee =>
  ({ id, nickname, accountTitle, bank: "Sahulat Bank", accountTail: "0000", isNew });

// Mirrors the docs/07 seed.
const PAYEES = [
  payee("ali-khan", "Ali Khan", "ALI KHAN"),
  payee("ali-raza", "Ali Raza", "ALI RAZA"),
  payee("bilal", "Bilal", "MUHAMMAD BILAL TRADERS"),
  payee("grocery", "Grocery store", "AL-MADINA GENERAL STORE"),
  payee("lesco", "LESCO", "LAHORE ELECTRIC SUPPLY COMPANY"),
  payee("bilal-ahmed", "Bilal Ahmed", "BILAL AHMED", true),
  payee("usman", "Usman bhai", "USMAN GHANI"),
];
const ids = (spoken: string) => matchPayee(spoken, PAYEES).candidates.map((c) => c.payee.id);

describe("phoneticKey", () => {
  it.each([
    ["muhammad", "mohammed"],
    ["khan", "kahn"],
    ["raza", "rasa"],
    ["raza", "reza"],
    ["usman", "osman"],
    ["bilal", "bilaal"],
    ["zainab", "zaynab"],
    ["qasim", "kasim"],
  ])("%s sounds like %s", (a, b) => {
    expect(phoneticKey(a)).toBe(phoneticKey(b));
  });

  it.each([
    ["ali", "raza"],
    ["bilal", "usman"],
    ["khan", "raza"],
  ])("%s differs from %s", (a, b) => {
    expect(phoneticKey(a)).not.toBe(phoneticKey(b));
  });
});

describe("normalizeName", () => {
  it("drops accents, punctuation, honorifics and expands abbreviations", () => {
    expect(normalizeName("Mr. Md. Ali-Khan Sahib")).toEqual(["muhammad", "ali", "khan"]);
    expect(normalizeName("Zoë")).toEqual(["zoe"]);
  });
  it("keeps an honorific when it is the whole name", () => {
    expect(normalizeName("Bhai")).toEqual(["bhai"]);
  });
});

describe("matchPayee", () => {
  it("exact full name is a confident match", () => {
    const m = matchPayee("Ali Khan", PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe("ali-khan");
    expect(m.confidence).toBe(1);
    expect(m.candidates[0].titleMismatch).toBe(false);
    expect(ids("Ali Khan")).not.toContain("ali-raza"); // "khan" names nobody in Ali Raza
  });

  it("a shared first name is ambiguous with both candidates and low confidence", () => {
    const m = matchPayee("Ali", PAYEES);
    expect(m.status).toBe("ambiguous");
    expect(ids("Ali").sort()).toEqual(["ali-khan", "ali-raza"]);
    expect(m.confidence).toBeLessThan(0.1);
  });

  it("an exact nickname beats a partial name, and flags the business title", () => {
    const m = matchPayee("Bilal", PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe("bilal");
    expect(m.candidates[0].titleMismatch).toBe(true); // MUHAMMAD BILAL TRADERS
    expect(m.candidates[1].payee.id).toBe("bilal-ahmed"); // still ranked, for the caller to see
    expect(m.candidates[1].titleMismatch).toBe(false);
  });

  it("full name of the new scam payee picks it, not the saved Bilal", () => {
    const m = matchPayee("Bilal Ahmed", PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe("bilal-ahmed");
  });

  it.each([
    ["ali kahn", "ali-khan"], // misspelling / ASR transposition
    ["Ali Raza sahib", "ali-raza"],
    ["alikhan", "ali-khan"], // ASR merged the words
    ["ALI RAZA", "ali-raza"],
    ["reza", "ali-raza"],
    ["Bilaal", "bilal"],
    ["Usman", "usman"], // nickname "Usman bhai" minus the honorific
    ["Osman", "usman"],
    ["usman ghani", "usman"], // matches the account title
    ["grocery", "grocery"],
    ["Lesco", "lesco"],
    ["muhammad bilal traders", "bilal"],
    ["mohammad bilal", "bilal"],
  ])("%s -> %s", (spoken, id) => {
    const m = matchPayee(spoken, PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe(id);
  });

  it("flags a title that does not contain the spoken name", () => {
    const m = matchPayee("grocery", PAYEES);
    expect(m.candidates[0].titleMismatch).toBe(true);
    const usman = matchPayee("usman", PAYEES);
    expect(usman.candidates[0].titleMismatch).toBe(false);
  });

  it.each(["Hamza", "Kim", "", "   ", "mr", "Ali Hassan", "zzzz"])("%j matches nobody", (spoken) => {
    expect(matchPayee(spoken, PAYEES)).toEqual({ status: "none", candidates: [], confidence: 0 });
  });

  it("works with no payees", () => {
    expect(matchPayee("Ali", []).status).toBe("none");
  });
});

describe("Urdu-script names", () => {
  it("transliterate to the Latin tokens, honorifics still dropped", () => {
    expect(normalizeName("علی خان")).toEqual(["ali", "khan"]);
    expect(normalizeName("علي خان صاحب")).toEqual(["ali", "khan"]); // Arabic-keyboard ي, and sahib
    expect(normalizeName("بھائی")).toEqual(["bhai"]);
    expect(normalizeName("علی خان کو")).toEqual(["ali", "khan"]); // a model that leaves the Urdu "to" on the name
    expect(normalizeName("Ali Khan ko")).toEqual(["ali", "khan"]);
  });

  // Every payee in the demo seed, as Urdu speech recognition writes them.
  const URDU: Record<string, string[]> = {
    "ali-khan": ["علی خان", "ali khan"],
    "ali-raza": ["علی رضا"],
    bilal: ["بلال", "محمد بلال"],
    "madina-store": ["مدینہ جنرل سٹور", "مدینہ"],
    "bilal-ahmed": ["بلال احمد"],
  };
  it("cover every seeded payee", () => {
    expect(Object.keys(URDU).sort()).toEqual(SEED.map((p) => p.id).sort());
  });
  it.each(Object.entries(URDU).flatMap(([id, spoken]) => spoken.map((s) => [s, id])))("%s -> %s", (spoken, id) => {
    const m = matchPayee(spoken, SEED);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe(id);
  });

  it("علی alone still asks: Ali Khan or Ali Raza?", () => {
    const m = matchPayee("علی", SEED);
    expect(m.status).toBe("ambiguous");
    expect(m.candidates.map((c) => c.payee.nickname).sort()).toEqual(["Ali Khan", "Ali Raza"]);
  });

  it.each(["حمزہ", "علی حسن", "زینب"])("%s matches nobody", (spoken) => {
    expect(matchPayee(spoken, SEED).status).toBe("none");
  });
});
