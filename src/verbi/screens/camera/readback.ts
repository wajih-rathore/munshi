// What Verbi says after a scan. Amounts in words, dates as a person says them; never shown on screen.
import type { BillInfo, QrInfo } from "@/lib/contracts";
import { enCamera } from "@/lib/i18n/en-camera";
import { amountInWords } from "@/lib/money";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const t = enCamera.readBack;

/** "2026-11" -> "November 2026". Anything else (e.g. a vision model's "NOV-26") is spoken as given. */
export function spokenMonth(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  return m && MONTHS[+m[2] - 1] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : month;
}

/** "2026-12-18" -> "18 December 2026". */
export function spokenDate(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return m && MONTHS[+m[2] - 1] ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : date;
}

export const billReadBack = (b: BillInfo) =>
  t.bill(b.biller, spokenMonth(b.month), amountInWords(b.amountDue), spokenDate(b.dueDate));

export const noteReadBack = (note: number) => t.note(amountInWords(note));

export function qrReadBack(qr: QrInfo): string {
  if (!qr.payeeName) return t.qrNoName;
  return qr.amount ? t.qrAmount(qr.payeeName, amountInWords(qr.amount)) : t.qr(qr.payeeName);
}
