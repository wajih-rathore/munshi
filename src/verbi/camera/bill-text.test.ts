import { describe, expect, it } from "vitest";
import truth from "../../../public/demo/bills/bills.json";
import { extractBillFields } from "./bill-text";
import ocr from "./fixtures/ocr-texts.json"; // real tesseract output for the demo bills (see the file's "source")

const expected = (id: string) => truth.find((t) => t.file === `${id}.png`)!;

describe("extractBillFields on recorded OCR text", () => {
  for (const o of ocr) {
    const { bill, language } = expected(o.id);
    if (language === "en") {
      it(`reads every field of ${o.id} (${o.source}) without fallbacks`, () => {
        expect(extractBillFields(o.text)).toEqual({ fields: bill, fallbacks: [] });
      });
    } else {
      // Urdu read with the English model: labels are garbage, so only the spike's label-free fallbacks find the
      // numbers, and the fallback flag is what sends these bills to /api/vision.
      it(`finds amount and due date of ${o.id} (${o.source}) by fallback only`, () => {
        const { fields, fallbacks } = extractBillFields(o.text);
        expect(fields).toMatchObject({ amountDue: bill.amountDue, dueDate: bill.dueDate });
        expect(fallbacks).toEqual(expect.arrayContaining(["amountDue", "dueDate"]));
      });
    }
  }
});

describe("extractBillFields formats", () => {
  it("reads PITC-style two-digit years and uppercase labels", () => {
    const text = "BILL MONTH OCT 26 TARIFF A-1a\nREADING DATE 28 OCT 26 ISSUE DATE 03 NOV 26\nDUE DATE 17 NOV 26 UNITS 342";
    expect(extractBillFields(text).fields).toMatchObject({ month: "2026-10", dueDate: "2026-11-17" });
  });

  it("takes the amount after the label, not the units or the late amount", () => {
    const text = "Units Consumed 612\nPayable After Due Date Rs. 13,489\nPayable Within Due Date Rs. 12,847";
    expect(extractBillFields(text).fields).toMatchObject({ amountDue: 12847, amountAfterDue: 13489 });
  });

  it("does not read the month out of a full date", () => {
    const { fields, fallbacks } = extractBillFields("Issue Date 05-Dec-2026\nSUMMARY 2025");
    expect(fields.month).toBeUndefined();
    expect(fallbacks).toEqual(["dueDate"]);
  });

  it("returns nothing for text that is not a bill", () => {
    expect(extractBillFields("hello world")).toEqual({ fields: {}, fallbacks: [] });
  });
});
