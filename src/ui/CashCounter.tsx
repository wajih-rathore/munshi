"use client";
import { useState, useSyncExternalStore } from "react";
import { Undo2 } from "lucide-react";
import type { Denomination } from "@/lib/contracts";
import { en } from "@/lib/i18n/en";
import { haptic } from "@/verbi/audio/haptics";
import { getSelfVoicing, speak, subscribeSelfVoicing } from "@/verbi/audio/tts";
import { Button } from "./Button";
import { NoteChip } from "./NoteChip";
import { addNote, groupPile, pileTotal, takeOne, type Pile } from "./cash";

const BIG: Denomination[] = [5000, 1000, 500, 100];
const SMALL: Denomination[] = [50, 20, 10];

/**
 * The amount picker when speech fails: tap notes to build the amount, hear the running total
 * (docs/DESIGN.md §5 "Amount fallback"). `hideTotal` for Private mode: the total is spoken, not shown.
 */
export function CashCounter({
  onDone,
  hideTotal,
  initial = [],
}: {
  onDone: (amount: number) => void;
  hideTotal?: boolean;
  initial?: Pile;
}) {
  const [pile, setPile] = useState<Pile>(initial);
  const [small, setSmall] = useState(false);
  const selfVoicing = useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const total = pileTotal(pile);

  const update = (next: Pile, said: string) => {
    setPile(next);
    haptic("tick");
    if (selfVoicing) void speak(said, { interrupt: true }); // TalkBack users get the status region instead
  };

  const tray = (notes: Denomination[]) => (
    <div className="grid grid-cols-2 gap-3">
      {notes.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => update(addNote(pile, n), en.cash.added(n, total + n))}
          className="grid place-items-center rounded-control bg-raised py-3 transition-transform duration-(--dur-press) ease-out motion-safe:active:scale-[0.96]"
        >
          <NoteChip value={n} size="lg" />
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-h-24 flex-col justify-end gap-3">
        {hideTotal ? (
          <p className="text-(length:--control-text) text-fg-2">{en.cash.hiddenTotal}</p>
        ) : (
          <>
            <p aria-hidden className="text-v-md">
              {total ? (
                <>
                  {en.cash.total} <span className="font-digits font-bold tabular-nums">{en.money.rs(total)}</span>
                </>
              ) : (
                <span className="font-medium text-fg-2">{en.cash.empty}</span>
              )}
            </p>
            {pile.length > 0 && (
              <div aria-hidden className="flex flex-wrap gap-4 pt-2 pr-3">
                {groupPile(pile).map(({ note, count }) => (
                  <NoteChip key={note} value={note} size="sm" count={count} />
                ))}
              </div>
            )}
          </>
        )}
        <p role="status" className="sr-only">
          {total ? en.cash.srTotal(total) : ""}
        </p>
      </div>

      {tray(BIG)}
      <Button variant="quiet" onClick={() => setSmall(!small)} className="self-start" expanded={small}>
        {small ? en.cash.fewer : en.cash.smaller}
      </Button>
      {small && tray(SMALL)}

      {/* Stacked: 28 px Verbi labels must not wrap to three lines. Done sits lowest, in the thumb zone. */}
      <div className="flex flex-col gap-3">
        <Button
          variant="secondary"
          icon={Undo2}
          disabled={!pile.length}
          onClick={() => update(takeOne(pile), en.cash.removed(total - pile[pile.length - 1]))}
        >
          {en.cash.takeAway}
        </Button>
        <Button disabled={!total} onClick={() => onDone(total)}>
          {en.cash.done}
        </Button>
      </div>
    </div>
  );
}
