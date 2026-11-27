import { enBank } from "@/lib/i18n/en-bank";

// Pakistan time for every user (no DST, so "yesterday" is exactly 24 h back).
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }); // 2026-11-27
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" }); // 27 Nov

/** "Today", "Yesterday" or "12 Nov", in Pakistan time. */
export function dayLabel(ts: string, now = new Date()): string {
  const day = dayKey.format(new Date(ts));
  if (day === dayKey.format(now)) return enBank.today;
  if (day === dayKey.format(new Date(now.getTime() - 86_400_000))) return enBank.yesterday;
  return dayMonth.format(new Date(ts));
}
