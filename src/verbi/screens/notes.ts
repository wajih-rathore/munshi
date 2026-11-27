import type { Denomination } from "@/lib/contracts";
import { groupPile } from "@/ui/cash";
import { DENOMINATIONS } from "@/ui/NoteChip";

/** An amount as the notes you would hand over, biggest first: 11000 -> 5000 ×2, 1000 ×1. Under Rs 10 is dropped. */
export function notesFor(amount: number) {
  const pile: Denomination[] = [];
  let left = Math.floor(amount);
  for (const note of DENOMINATIONS) for (; left >= note; left -= note) pile.push(note);
  return groupPile(pile);
}
