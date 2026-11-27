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
    <div className="relative flex justify-between gap-3 px-4 pt-2 pb-6">
      <Button variant="quiet" icon={Repeat} speakOnTouch onClick={() => onAction({ type: "repeat" })}>
        {t.common.sayAgain}
      </Button>
      <Button variant="quiet" icon={Menu} speakOnTouch onClick={() => onAction({ type: "menu" })}>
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
      <div className="pointer-events-none relative">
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
      <p aria-hidden className="pointer-events-none relative mt-auto px-6 text-center text-v-sm text-fg-2">
        {ctx.frozen && phase === "idle" ? t.home.hint.frozen : t.home.hint[phase]}
      </p>
      <Alternatives onAction={onAction} />
      <p role="status" className="sr-only">
        {phase === "speaking" ? "" : word}
      </p>
    </div>
  );
}
