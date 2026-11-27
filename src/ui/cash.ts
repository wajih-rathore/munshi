// "Count it like cash" (docs/08 principle 7): the amount is the notes you tapped. Pure, unit-tested.
import type { Denomination } from "@/lib/contracts";

export type Pile = readonly Denomination[]; // in the order they were tapped

export const addNote = (pile: Pile, note: Denomination): Pile => [...pile, note];

export const takeOne = (pile: Pile): Pile => pile.slice(0, -1);

export const pileTotal = (pile: Pile): number => pile.reduce((sum, n) => sum + n, 0);

/** Biggest note first, with counts: [5000, 1000, 5000] -> [{note: 5000, count: 2}, {note: 1000, count: 1}]. */
export function groupPile(pile: Pile): { note: Denomination; count: number }[] {
  const counts = new Map<Denomination, number>();
  for (const n of pile) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].map(([note, count]) => ({ note, count })).sort((a, b) => b.note - a.note);
}
