"use client";
import { Lock, Snowflake } from "lucide-react";
import { screens as t } from "@/lib/i18n/live";
import { Button, ThumbprintHold } from "@/ui";
import { Alternatives, Strip } from "./Home";
import { TalkSurface } from "./TalkSurface";
import type { OnAction, VerbiContext } from "./view";

/**
 * B9. Frozen: still a talk surface, because talking is how you unfreeze (the engine then asks for the passkey).
 * Locked: the thumbprint unlocks (a passkey sign-in).
 */
export function Frozen({ kind, ctx, onAction }: { kind: "frozen" | "locked"; ctx: VerbiContext; onAction: OnAction }) {
  if (kind === "locked")
    return (
      <div className="flex flex-1 flex-col">
        <Strip ctx={ctx} />
        <div className="flex flex-1 flex-col items-center gap-6 px-6 pt-10 pb-6 text-center">
          <Lock aria-hidden className="size-20" />
          <h1 className="text-v-lg">{t.frozen.locked}</h1>
          <ThumbprintHold label={t.frozen.unlock} onConfirm={() => onAction({ type: "hold_complete" })} className="w-full flex-1" />
        </div>
      </div>
    );
  return (
    <div className="relative flex flex-1 flex-col">
      <div className="relative z-10">
        <Strip ctx={{ ...ctx, frozen: true }} />
      </div>
      <div className="pointer-events-none relative flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <Snowflake aria-hidden className="size-24" />
        <h1 className="text-v-lg text-balance">{t.frozen.frozen}</h1>
      </div>
      <TalkSurface label={t.home.surface} onAction={onAction} className="absolute inset-0 focus-visible:-outline-offset-8" />
      <p aria-hidden className="pointer-events-none relative px-6 text-center text-v-sm">
        {t.home.hint.frozen}
      </p>
      <div className="relative px-6 pb-2">
        <Button icon={Lock} speakOnTouch onClick={() => onAction({ type: "unfreeze" })} className="w-full">
          {t.frozen.unfreeze}
        </Button>
      </div>
      <Alternatives onAction={onAction} />
    </div>
  );
}
