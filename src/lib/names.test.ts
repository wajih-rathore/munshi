import { describe, expect, it } from "vitest";
import type { Payee } from "@/lib/contracts";
import { PAYEES as SEED } from "@/server/bank/seed";
import { matchPayee, normalizeName, phoneticKey } from "./names";

const payee = (id: string, nickname: string, accountTitle: string, isNew = false): Payee =>
  ({ id, nickname, accountTitle, bank: "Sahulat Bank", accountTail: "0000", isNew });

// Made-up payees that exercise the ambiguity and title-mismatch rules (the real seed is covered below).
const PAYEES = [
  payee("ali-aan", "Ali Aan", "ALI AAN"),
  payee("ali-qureshi", "Ali Qureshi", "ALI QURESHI"),
  payee("zahid", "Zahid", "MUHAMMAD ZAHID TRADERS"),
  payee("grocery", "Grocery store", "AL-MADINA GENERAL STORE"),
  payee("lesco", "LESCO", "LAHORE ELECTRIC SUPPLY COMPANY"),
  payee("zahid-shah", "Zahid Shah", "ZAHID SHAH", true),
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
    ["zahid", "zahed"],
    ["zainab", "zaynab"],
    ["qasim", "kasim"],
  ])("%s sounds like %s", (a, b) => {
    expect(phoneticKey(a)).toBe(phoneticKey(b));
  });

  it.each([
    ["ali", "raza"],
    ["zahid", "usman"],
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
    const m = matchPayee("Ali Aan", PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe("ali-aan");
    expect(m.confidence).toBe(1);
    expect(m.candidates[0].titleMismatch).toBe(false);
    expect(ids("Ali Aan")).not.toContain("ali-qureshi"); // "aan" names nobody in Ali Qureshi
  });

  it("a shared first name is ambiguous with both candidates and low confidence", () => {
    const m = matchPayee("Ali", PAYEES);
    expect(m.status).toBe("ambiguous");
    expect(ids("Ali").sort()).toEqual(["ali-aan", "ali-qureshi"]);
    expect(m.confidence).toBeLessThan(0.1);
  });

  it("an exact nickname beats a partial name, and flags the business title", () => {
    const m = matchPayee("Zahid", PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe("zahid");
    expect(m.candidates[0].titleMismatch).toBe(true); // MUHAMMAD ZAHID TRADERS
    expect(m.candidates[1].payee.id).toBe("zahid-shah"); // still ranked, for the caller to see
    expect(m.candidates[1].titleMismatch).toBe(false);
  });

  it("full name of a new payee picks it, not the saved Zahid", () => {
    const m = matchPayee("Zahid Shah", PAYEES);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe("zahid-shah");
  });

  it.each([
    ["ali aaan", "ali-aan"], // misspelling / ASR transposition
    ["Ali Qureshi sahib", "ali-qureshi"],
    ["aliaan", "ali-aan"], // ASR merged the words
    ["ALI QURESHI", "ali-qureshi"],
    ["kureshi", "ali-qureshi"],
    ["Zahed", "zahid"],
    ["Usman", "usman"], // nickname "Usman bhai" minus the honorific
    ["Osman", "usman"],
    ["usman ghani", "usman"], // matches the account title
    ["grocery", "grocery"],
    ["Lesco", "lesco"],
    ["muhammad zahid traders", "zahid"],
    ["mohammad zahid", "zahid"],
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

  it.each(["Farhan", "Kim", "", "   ", "mr", "Ali Hassan", "zzzz"])("%j matches nobody", (spoken) => {
    expect(matchPayee(spoken, PAYEES)).toEqual({ status: "none", candidates: [], confidence: 0 });
  });

  it("works with no payees", () => {
    expect(matchPayee("Ali", []).status).toBe("none");
  });
});

describe("Urdu-script names", () => {
  it("transliterate to the Latin tokens, honorifics still dropped", () => {
    expect(normalizeName("علی آن")).toEqual(["ali", "aan"]);
    expect(normalizeName("علي خان صاحب")).toEqual(["ali", "khan"]); // Arabic-keyboard ي, and sahib
    expect(normalizeName("بھائی")).toEqual(["bhai"]);
    expect(normalizeName("علی آن کو")).toEqual(["ali", "aan"]); // a model that leaves the Urdu "to" on the name
    expect(normalizeName("Ali Aan ko")).toEqual(["ali", "aan"]);
  });

  // Every payee in the demo seed, as Urdu speech recognition writes them.
  const URDU: Record<string, string[]> = {
    "ali-aan": ["علی آن", "ali aan", "علی", "علی آن کو"],
    "sagar-mehmood": ["ساگر", "ساگر کو", "ساگر محمود", "محمود کو"],
    "akif-jawad": ["عاکف", "عاکف کو", "عاکف جواد", "جواد کو"],
    "wajih-rathore": ["وجیہ", "وجیہ کو", "وجیہ راٹھور", "راٹھور کو"],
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

  it("علی alone is Ali Aan: there is only one Ali, so no question", () => {
    expect(matchPayee("علی", PAYEES.slice(0, 1)).status).toBe("match");
  });
  it("علی still asks when two Alis are saved", () => {
    const m = matchPayee("علی", PAYEES);
    expect(m.status).toBe("ambiguous");
    expect(m.candidates.map((c) => c.payee.nickname).sort()).toEqual(["Ali Aan", "Ali Qureshi"]);
  });

  it.each(["فرحان", "علی حسن", "زینب"])("%s matches nobody", (spoken) => {
    expect(matchPayee(spoken, SEED).status).toBe("none");
  });
});

describe("the Noctis team in the demo seed", () => {
  // English, Roman Urdu and likely speech-to-text spellings; first name, surname or both.
  it.each([
    ["sagar", "sagar-mehmood"], ["saagar", "sagar-mehmood"], ["Sagar Mehmood", "sagar-mehmood"], ["mehmood", "sagar-mehmood"],
    ["mahmood", "sagar-mehmood"], ["sagar mahmood", "sagar-mehmood"], ["sagar ko", "sagar-mehmood"],
    ["akif", "akif-jawad"], ["aakif", "akif-jawad"], ["aqif", "akif-jawad"], ["Akif Jawad", "akif-jawad"],
    ["jawad", "akif-jawad"], ["jawaad", "akif-jawad"],
    ["wajih", "wajih-rathore"], ["wajeeh", "wajih-rathore"], ["waji", "wajih-rathore"], ["Wajih Rathore", "wajih-rathore"],
    ["rathore", "wajih-rathore"], ["rathor", "wajih-rathore"], ["rathaur", "wajih-rathore"], ["wajeeh rathor", "wajih-rathore"],
    ["ali", "ali-aan"], // the only Ali: no clarify question
  ])("%s -> %s, with no question", (spoken, id) => {
    const m = matchPayee(spoken, SEED);
    expect(m.status).toBe("match");
    expect(m.candidates[0].payee.id).toBe(id);
    expect(m.candidates[0].titleMismatch).toBe(false);
  });

  it("each first name is unique, so none is ambiguous", () => {
    for (const first of ["Ali", "Sagar", "Akif", "Wajih"]) expect(matchPayee(first, SEED).status).toBe("match");
  });
});
