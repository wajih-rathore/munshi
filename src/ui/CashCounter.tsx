"use client";
import { useState, useSyncExternalStore } from "react";
import { Undo2 } from "lucide-react";
import type { Denomination } from "@/lib/contracts";
import { strings } from "@/lib/i18n/live";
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
          onClick={() => update(addNote(pile, n), strings.cash.added(n, total + n))}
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
          // Until a note is counted, say why Done is off (as Open mode does).
          <p className="text-(length:--control-text) text-fg-2">{total ? strings.cash.hiddenTotal : strings.cash.empty}</p>
        ) : (
          <>
            <p aria-hidden className="text-v-md">
              {total ? (
                <>
                  {strings.cash.total} <span className="font-digits font-bold tabular-nums">{strings.money.rs(total)}</span>
                </>
              ) : (
                <span className="font-medium text-fg-2">{strings.cash.empty}</span>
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
          {total ? strings.cash.srTotal(total) : ""}
        </p>
      </div>

      {tray(BIG)}
      <Button variant="quiet" onClick={() => setSmall(!small)} className="self-start" expanded={small}>
        {small ? strings.cash.fewer : strings.cash.smaller}
      </Button>
      {small && tray(SMALL)}

      {/* Stacked: 28 px Verbi labels must not wrap to three lines. Done sits lowest, in the thumb zone. */}
      <div className="flex flex-col gap-3">
        <Button
          variant="secondary"
          icon={Undo2}
          disabled={!pile.length}
          onClick={() => update(takeOne(pile), strings.cash.removed(total - pile[pile.length - 1]))}
        >
          {strings.cash.takeAway}
        </Button>
        <Button disabled={!total} onClick={() => onDone(total)}>
          {strings.cash.done}
        </Button>
      </div>
    </div>
  );
}
