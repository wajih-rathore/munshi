// What Verbi says after a scan. Amounts in words, dates as a person says them; never shown on screen.
import type { BillInfo, QrInfo } from "@/lib/contracts";
import { enCamera } from "@/lib/i18n/en-camera";
import { currentLang, type Lang } from "@/lib/i18n/lang";
import { urCamera } from "@/lib/i18n/ur-camera";
import { amountInWords, amountInWordsUr } from "@/lib/money";

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ur: ["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"],
};
const say = (lang: Lang) => (lang === "ur" ? { t: urCamera.readBack, words: amountInWordsUr } : { t: enCamera.readBack, words: amountInWords });

/** "2026-11" -> "November 2026". Anything else (e.g. a vision model's "NOV-26") is spoken as given. */
export function spokenMonth(month: string, lang: Lang = "en"): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  const months = MONTHS[lang];
  return m && months[+m[2] - 1] ? `${months[+m[2] - 1]} ${m[1]}` : month;
}

/** "2026-12-18" -> "18 December 2026". */
export function spokenDate(date: string, lang: Lang = "en"): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const months = MONTHS[lang];
  return m && months[+m[2] - 1] ? `${+m[3]} ${months[+m[2] - 1]} ${m[1]}` : date;
}

export function billReadBack(b: BillInfo, lang = currentLang()) {
  const { t, words } = say(lang);
  return t.bill(b.biller, spokenMonth(b.month, lang), words(b.amountDue), spokenDate(b.dueDate, lang));
}

export function noteReadBack(note: number, lang = currentLang()) {
  const { t, words } = say(lang);
  return t.note(words(note));
}

export function qrReadBack(qr: QrInfo, lang = currentLang()): string {
  const { t, words } = say(lang);
  if (!qr.payeeName) return t.qrNoName;
  return qr.amount ? t.qrAmount(qr.payeeName, words(qr.amount)) : t.qr(qr.payeeName);
}
