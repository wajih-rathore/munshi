import { describe, expect, it } from "vitest";
import { buildEmvQr, crc16, parseEmvQr, parseTlv, type EmvField } from "./emv";

// SBP annex (DISD CL 1/2022) multi-scheme merchant sample, rejoined from the PDF; its CRC 5376 checks out.
const SBP_SAMPLE =
  "00020101021202164000123456789012041653451234567890121516634512345678901227420010A0000007360124PK73FAYS35553900000000005204599953035865802PK5916AZIZGeneralStore6007KARACHI62890117234567854321234560211032400000000316AZIZGeneralStore05131238765432123071245678909876563045376";
// P2P sample from realrashid/raast-qr docs/advanced/payload-format.md (synthetic IBAN).
const P2P_SAMPLE = "0002020102120202000424PK33ABCD000000000000000005042500071231122026235910040CDF";

const IBAN = "PK36SCBL0000001123456702";
const BASE: EmvField[] = [
  ["00", "01"],
  ["01", "12"],
  ["27", [["00", "A000000736"], ["01", IBAN], ["02", "03001234567"]]],
  ["52", "5411"],
  ["53", "586"],
  ["54", "1200"],
  ["58", "PK"],
  ["59", "Al-Madina Store"],
  ["60", "Lahore"],
];
const merchantFields = (overrides: Record<string, EmvField[1]> = {}): EmvField[] =>
  BASE.map(([tag, value]) => [tag, overrides[tag] ?? value]);

describe("crc16", () => {
  it("matches the CRC-16/CCITT-FALSE check value", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("pads to 4 hex chars", () => {
    expect(crc16("")).toBe("FFFF");
    expect(crc16("x")).toMatch(/^[0-9A-F]{4}$/);
  });
});

describe("parseTlv", () => {
  it("splits top-level fields and nested templates", () => {
    const fields = parseTlv("000201270800041234")!;
    expect(fields).toEqual([
      { tag: "00", length: 2, value: "01" },
      { tag: "27", length: 8, value: "00041234" },
    ]);
    expect(parseTlv(fields[1].value)).toEqual([{ tag: "00", length: 4, value: "1234" }]);
  });
  it.each(["0", "000", "00020", "0005abc", "ab0201", "00x201", "0002010"])("%j is malformed -> null", (s) => {
    expect(parseTlv(s)).toBeNull();
  });
  it("empty payload is no fields", () => {
    expect(parseTlv("")).toEqual([]);
  });
});

describe("parseEmvQr", () => {
  it("decodes the SBP annex merchant sample (Raast template in tag 27)", () => {
    expect(parseEmvQr(SBP_SAMPLE)).toEqual({
      kind: "merchant",
      payeeName: "AZIZGeneralStore",
      iban: "PK73FAYS3555390000000000",
      city: "KARACHI",
      valid: true,
      raw: SBP_SAMPLE,
    });
  });

  it("decodes an SBP P2P code (tag 00 = 02, IBAN in 04, amount in 05, CRC in 10)", () => {
    expect(parseEmvQr(P2P_SAMPLE)).toEqual({
      kind: "p2p",
      iban: "PK33ABCD0000000000000000",
      amount: 2500,
      valid: true,
      raw: P2P_SAMPLE,
    });
  });

  it("decodes the shipped demo codes (public/demo/qr/README.md)", () => {
    const merchant =
      "00020101021226560012com.p2pqrpay0108SAHLPKKA0224PK69SAHL010023450000911752045411530358654071200.005802PK5915Al-Madina Store6006Lahore62120108INV-00426304CE50";
    const person =
      "00020101021126560012com.p2pqrpay0108SAHLPKKA0224PK98SAHL01002345000045215204000053035865802PK5908Ali Khan6006Lahore6304DB6C";
    expect(parseEmvQr(merchant)).toMatchObject({
      kind: "merchant",
      payeeName: "Al-Madina Store",
      iban: "PK69SAHL0100234500009117",
      amount: 1200,
      city: "Lahore",
      valid: true,
    });
    // EMV merchant format (tag 00 = 01), so kind is "merchant" even though it pays a person.
    expect(parseEmvQr(person)).toMatchObject({ payeeName: "Ali Khan", iban: "PK98SAHL0100234500004521", valid: true });
  });

  it("round-trips a built merchant code with amount, IBAN and Raast ID", () => {
    const qr = buildEmvQr(merchantFields());
    expect(qr.slice(-8, -4)).toBe("6304");
    expect(parseEmvQr(qr)).toMatchObject({
      kind: "merchant",
      payeeName: "Al-Madina Store",
      iban: IBAN,
      raastId: "03001234567",
      amount: 1200,
      city: "Lahore",
      valid: true,
    });
  });

  it("round-trips a built P2P code with the CRC in tag 10", () => {
    const qr = buildEmvQr([["00", "02"], ["01", "11"], ["02", "30"], ["04", IBAN], ["05", "500.50"]]);
    expect(qr.slice(-8, -4)).toBe("1004");
    expect(parseEmvQr(qr)).toMatchObject({ kind: "p2p", iban: IBAN, amount: 500.5, valid: true });
  });

  it("prefers the Raast template over other schemes' templates", () => {
    const other = "PK00ABCD1111111111111111";
    const fields = merchantFields();
    fields.splice(2, 0, ["26", [["00", "com.example"], ["01", other]]]);
    const qr = buildEmvQr(fields);
    expect(parseEmvQr(qr).iban).toBe(IBAN);
  });

  it("a static code without an amount leaves amount undefined", () => {
    const fields = merchantFields().filter(([tag]) => tag !== "54");
    expect(parseEmvQr(buildEmvQr(fields))).toMatchObject({ valid: true, amount: undefined });
  });

  it("tolerates surrounding whitespace and a lowercase CRC", () => {
    const qr = buildEmvQr(merchantFields());
    expect(parseEmvQr(`  ${qr}\n`).valid).toBe(true);
    expect(parseEmvQr(qr.slice(0, -4) + qr.slice(-4).toLowerCase()).valid).toBe(true);
  });

  it("any single-character change is rejected and reveals nothing", () => {
    const qr = buildEmvQr(merchantFields());
    for (let i = 0; i < qr.length; i++) {
      const swapped = qr[i] === "1" ? "2" : "1";
      const tampered = qr.slice(0, i) + swapped + qr.slice(i + 1);
      const info = parseEmvQr(tampered);
      expect(info.valid, `index ${i}`).toBe(false);
      expect(info.payeeName ?? info.iban ?? info.amount).toBeUndefined();
    }
  });

  const built = (fields: EmvField[]) => buildEmvQr(fields);
  it.each([
    ["empty", ""],
    ["text", "hello world"],
    ["a URL", "https://example.com/pay?amount=5000"],
    ["truncated", buildEmvQr(merchantFields()).slice(0, 40)],
    ["CRC stripped", buildEmvQr(merchantFields()).slice(0, -8)],
    ["wrong CRC", buildEmvQr(merchantFields()).slice(0, -4) + "0000"],
    ["length overrun", "000201015912AB6304ABCD"],
    ["unknown format 03", built([["00", "03"], ["59", "X"]])],
    ["format tag not first", built([["01", "12"], ["00", "01"], ["53", "586"], ["59", "X"]])],
    ["foreign currency", built(merchantFields({ "53": "840" }))],
    ["missing currency", built(merchantFields().filter(([t]) => t !== "53"))],
    ["missing name", built(merchantFields().filter(([t]) => t !== "59"))],
    ["zero amount", built(merchantFields({ "54": "0" }))],
    ["non-numeric amount", built(merchantFields({ "54": "12a0" }))],
    ["negative amount", built(merchantFields({ "54": "-500" }))],
    ["duplicate name tag", built([...merchantFields(), ["59", "Scammer"]])],
    ["P2P without IBAN", built([["00", "02"], ["01", "11"], ["02", "30"]])],
    ["P2P with bad IBAN", built([["00", "02"], ["01", "11"], ["02", "30"], ["04", "PK36SCBL00000011234567"]])],
    ["P2P with merchant CRC tag", built(merchantFields({ "00": "02" })).replace(/1004(?=.{4}$)/, "6304")],
    ["binary junk", "\u0000￿\u{1f600}0002"],
  ])("%s -> valid: false", (_, payload) => {
    const info = parseEmvQr(payload);
    expect(info.valid).toBe(false);
    expect(info.raw).toBe(payload);
  });

  it("never throws on random input", () => {
    let seed = 42;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let n = 0; n < 500; n++) {
      const s = Array.from({ length: Math.floor(rand() * 120) }, () => String.fromCharCode(32 + rand() * 95)).join("");
      expect(() => parseEmvQr(s)).not.toThrow();
      expect(() => parseEmvQr("000201" + s)).not.toThrow();
    }
  });
});

describe("buildEmvQr", () => {
  it("rejects fields that cannot be encoded", () => {
    expect(() => buildEmvQr([["5", "x"]])).toThrow();
    expect(() => buildEmvQr([["59", "x".repeat(100)]])).toThrow();
  });
});
