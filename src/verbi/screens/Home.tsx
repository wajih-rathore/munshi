"use client";
import { Menu, Repeat } from "lucide-react";
import { enScreens as t } from "@/lib/i18n/en-screens";
import { Button, StatusStrip } from "@/ui";
import { Line } from "./Line";
import { TalkSurface } from "./TalkSurface";
import type { HomePhase, OnAction, VerbiContext } from "./view";

export const Strip = ({ ctx }: { ctx: VerbiContext }) => (
  <StatusStrip privacy={ctx.privacy} audio={ctx.audio} guardian={ctx.guardian} frozen={ctx.frozen} />
);

/** Say again / Menu: the single-pointer alternatives to the two-finger tap and the swipe (WCAG 2.5.1). */
export function Alternatives({ onAction }: { onAction: OnAction }) {
  return (
    // Icon over label: two bordered buttons side by side at Verbi's 28 px text only fit stacked.
    <div className="relative grid grid-cols-2 gap-3 px-6 pt-4 pb-6">
      <Button variant="secondary" icon={Repeat} speakOnTouch onClick={() => onAction({ type: "repeat" })} className="flex-col gap-1! px-2!">
        {t.common.sayAgain}
      </Button>
      <Button variant="secondary" icon={Menu} speakOnTouch onClick={() => onAction({ type: "menu" })} className="flex-col gap-1! px-2!">
        {t.common.menu}
      </Button>
    </div>
  );
}

/**
 * B2: the whole screen is the talk target; the Line shows the state; the only words are the state word and
 * a dim hint. No transcript, name or amount ever enters the DOM (docs/DESIGN.md §5 B2).
 */
export function Home({ phase, ctx, onAction, level }: { phase: HomePhase; ctx: VerbiContext; onAction: OnAction; level?: () => number }) {
  const word = phase === "idle" ? "" : t.home.word[phase];
  return (
    <div className="relative flex flex-1 flex-col">
      <h1 className="sr-only">{t.home.title}</h1>
      <div className="relative z-10">
        <Strip ctx={ctx} />
      </div>
      <TalkSurface label={t.home.surface} onAction={onAction} className="absolute inset-0 focus-visible:-outline-offset-8">
        <span className="absolute inset-x-0 top-[45%] -translate-y-1/2">
          <Line phase={phase} level={level} />
        </span>
        <span aria-hidden className="absolute inset-x-6 top-[calc(45%+5rem)] text-center text-v-md">
          {word}
        </span>
      </TalkSurface>
      <p aria-hidden className="pointer-events-none relative mt-auto px-6 text-center text-v-sm">
        {ctx.frozen && phase === "idle" ? t.home.hint.frozen : t.home.hint[phase]}
      </p>
      <Alternatives onAction={onAction} />
      <p role="status" className="sr-only">
        {phase === "speaking" ? "" : word}
      </p>
    </div>
  );
}
