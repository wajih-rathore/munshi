// OCR text -> BillInfo fields for Pakistani utility bills (LESCO/IESCO style). Ported from the camera-ocr spike:
// label-anchored values first, then the spike's label-free fallbacks (which are what make garbled text "work",
// so any fallback use is reported and the caller should ask /api/vision instead).
import type { BillInfo } from "@/lib/contracts";

/** dueDate is ISO (YYYY-MM-DD) and month is YYYY-MM. */
export type BillText = { fields: Partial<BillInfo>; fallbacks: (keyof BillInfo)[] };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MON = `(${MONTHS.join("|")})[a-z]*\\.?`;
const SEP = `\\s*[-/.,' ]?\\s*`;
const YEAR = `(\\d{4}|\\d{2})(?!\\d)`;
// "18-Dec-2026", "18 DEC 26"
const DATE = new RegExp(`(?<!\\d)(\\d{1,2})${SEP}${MON}${SEP}${YEAR}`, "i");
// "NOV-26", "November 2026"
const MONTH = new RegExp(`\\b${MON}${SEP}${YEAR}`, "i");
// PITC reference number: 2-5-7 digits, printed "04 11115 3456789"
const REF = /(?<!\d)(\d{2})[ -]?(\d{5})[ -]?(\d{7})(?!\d)/;
// 3+ digit amount, with or without thousands commas
const AMOUNT = /(?<![\d,])(\d{1,3}(?:,\d{3})+|\d{3,7})(?![\d,])/;
const BILLER = /\b(LESCO|IESCO|MEPCO|FESCO|GEPCO|PESCO|HESCO|SEPCO|QESCO|TESCO|SNGPL|SSGC)\b/i;
// The acronym is often only in the logo, which OCR misses; the company name is printed as text.
const DISCOS: Record<string, string> = {
  lahore: "LESCO", islamabad: "IESCO", multan: "MEPCO", faisalabad: "FESCO", gujranwala: "GEPCO",
  peshawar: "PESCO", hyderabad: "HESCO", sukkur: "SEPCO", quetta: "QESCO", tribal: "TESCO",
};
const COMPANY = new RegExp(`\\b(${Object.keys(DISCOS).join("|")})\\s+electric`, "i");

const pad = (n: number) => String(n).padStart(2, "0");
const year = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));
const month = (m: string) => MONTHS.indexOf(m.slice(0, 3).toLowerCase()) + 1;
const isoDate = (m: RegExpMatchArray) => `${year(m[3])}-${pad(month(m[2]))}-${pad(Number(m[1]))}`;
const amount = (s: string) => Number(s.replace(/,/g, ""));
const globalRe = (re: RegExp) => new RegExp(re.source, re.flags + "g");

/** First `value` match after `label` on the same line. */
function after(lines: string[], label: RegExp, value: RegExp): RegExpExecArray | null {
  for (const line of lines) {
    const l = label.exec(line);
    const v = l && value.exec(line.slice(l.index + l[0].length));
    if (v) return v;
  }
  return null;
}

export function extractBillFields(text: string): BillText {
  const lines = text.split("\n");
  const fields: Partial<BillInfo> = {};
  const fallbacks: (keyof BillInfo)[] = [];

  const biller = BILLER.exec(text)?.[1].toUpperCase() ?? DISCOS[COMPANY.exec(text)?.[1].toLowerCase() ?? ""];
  if (biller) fields.biller = biller;
  const ref = REF.exec(text);
  if (ref) fields.consumerNumber = ref[1] + ref[2] + ref[3];

  const undated = text.replace(globalRe(DATE), " "); // so "Dec-2026" inside "05-Dec-2026" is not read as a month
  const labelled = after(lines, /bill(ing)?\s*month/i, MONTH);
  const mm = labelled ?? MONTH.exec(undated);
  if (mm) fields.month = `${year(mm[2])}-${pad(month(mm[1]))}`;
  if (mm && !labelled) fallbacks.push("month");

  const due = after(lines, /due\s*date/i, DATE);
  if (due) fields.dueDate = isoDate(due);
  else {
    // Spike fallback: the due date is the latest date printed on the bill.
    const latest = [...text.matchAll(globalRe(DATE))].map(isoDate).sort().at(-1);
    if (latest) {
      fields.dueDate = latest;
      fallbacks.push("dueDate");
    }
  }

  // "within" alone too: table cells wrap "PAYABLE / WITHIN / DUE DATE" over several lines
  const within = after(lines, /payable(?!\s*after)|within/i, AMOUNT);
  const late = after(lines, /after\s*due/i, AMOUNT);
  if (within) fields.amountDue = amount(within[1]);
  if (late) fields.amountAfterDue = amount(late[1]);
  if (!within) {
    // Spike fallback: the amount is the one with a late-payment twin 2-15% higher.
    const plain = undated.replace(globalRe(REF), " ");
    const nums = [...new Set([...plain.matchAll(globalRe(AMOUNT))].map((n) => amount(n[1])))];
    const a = nums.find((x) => nums.some((y) => y >= x * 1.02 && y <= x * 1.15));
    if (a) {
      fields.amountDue = a;
      fields.amountAfterDue ??= nums.find((y) => y >= a * 1.02 && y <= a * 1.15);
      fallbacks.push("amountDue");
    }
  }
  return { fields, fallbacks };
}
