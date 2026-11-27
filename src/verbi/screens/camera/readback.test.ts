import { describe, expect, it } from "vitest";
import { billReadBack, noteReadBack, qrReadBack, spokenDate, spokenMonth } from "./readback";

describe("camera read-backs", () => {
  it("speaks the bill's biller, month, amount and due date in words", () => {
    const bill = { biller: "LESCO", consumerNumber: "04111153456789", month: "2026-11", amountDue: 12847, dueDate: "2026-12-18" };
    expect(billReadBack(bill)).toBe(
      "This is your LESCO bill for November 2026. twelve thousand eight hundred forty seven rupees to pay, by 18 December 2026.",
    );
  });

  it("speaks the bill in Urdu, amount in Urdu words", () => {
    const bill = { biller: "LESCO", consumerNumber: "04111153456789", month: "2026-11", amountDue: 5000, dueDate: "2026-12-18" };
    expect(billReadBack(bill, "ur")).toBe("یہ آپ کا LESCO کا نومبر 2026 کا بل ہے۔ پانچ ہزار روپے دینے ہیں، 18 دسمبر 2026 تک۔");
  });

  it("passes through dates and months it does not recognise", () => {
    expect(spokenMonth("NOV-26")).toBe("NOV-26");
    expect(spokenMonth("2026-13")).toBe("2026-13");
    expect(spokenDate("2026-01-05")).toBe("5 January 2026");
    expect(spokenDate("18 Dec 2026")).toBe("18 Dec 2026");
  });

  it("speaks a note's value", () => {
    expect(noteReadBack(5000)).toBe("This note is five thousand rupees.");
  });

  it("speaks the QR payee, with the amount when the code has one", () => {
    const base = { kind: "merchant" as const, valid: true, raw: "" };
    expect(qrReadBack({ ...base, payeeName: "Al-Madina Store", amount: 1200 })).toBe(
      "This code is for Al-Madina Store, one thousand two hundred rupees.",
    );
    expect(qrReadBack({ ...base, kind: "p2p", payeeName: "Ali Khan" })).toBe("This code is for Ali Khan.");
    expect(qrReadBack(base)).toBe("This code has no name on it.");
  });
});
