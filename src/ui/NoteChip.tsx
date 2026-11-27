import type { Denomination } from "@/lib/contracts";
import { strings } from "@/lib/i18n/live";

export const DENOMINATIONS: readonly Denomination[] = [5000, 1000, 500, 100, 50, 20, 10];

// Fill, digit colour and print-margin colour per note (docs/DESIGN.md §2.4). Spelled out for Tailwind.
const NOTE: Record<Denomination, string> = {
  10: "bg-note-10 text-white border-white/45",
  20: "bg-note-20 text-tile-ink border-tile-ink/35",
  50: "bg-note-50 text-white border-white/45",
  100: "bg-note-100 text-white border-white/45",
  500: "bg-note-500 text-white border-white/45",
  1000: "bg-note-1000 text-white border-white/45",
  5000: "bg-note-5000 text-tile-ink border-tile-ink/35",
};

// The chip is sized in em from its root font size, so it scales with the user's text size.
const SIZE = { sm: "w-16 h-8 text-[0.5rem]", md: "w-28 h-14 text-[0.875rem]", lg: "w-38 h-19 text-[1.1875rem]" } as const;

/**
 * A stylised rupee note: the note's colour, a print margin, a portrait window and big digits.
 * Never a banknote photo. Money is always this rectangle (docs/DESIGN.md §1).
 */
export function NoteChip({ value, size = "md", count }: { value: Denomination; size?: keyof typeof SIZE; count?: number }) {
  const label = count && count > 1 ? strings.notes.count(value, count) : strings.notes.name(value);
  return (
    <span role="img" aria-label={label} className={`relative inline-block shrink-0 rounded-note ${NOTE[value]} ${SIZE[size]}`}>
      <span aria-hidden className="absolute inset-[0.3em] rounded-[0.15em] border-[0.14em] border-inherit" />
      <span aria-hidden className="absolute top-1/2 right-[9%] aspect-square h-[42%] -translate-y-1/2 rounded-full border-[0.14em] border-inherit" />
      <span aria-hidden className="absolute top-[0.55em] left-[0.75em] text-[0.8em] leading-none font-semibold">
        Rs
      </span>
      <span aria-hidden className="absolute bottom-[0.5em] left-[0.7em] font-digits text-[1.55em] leading-none font-bold tabular-nums">
        {value}
      </span>
      {count && count > 1 && (
        <span aria-hidden className="absolute -top-[0.7em] -right-[0.7em] rounded-full bg-fg px-[0.5em] py-[0.15em] font-digits text-[1.1em] leading-tight font-bold text-canvas tabular-nums">
          ×{count}
        </span>
      )}
    </span>
  );
}
