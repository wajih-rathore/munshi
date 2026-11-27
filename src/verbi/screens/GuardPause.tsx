"use client";
import { Clock, PhoneCall, ShieldCheck, X } from "lucide-react";
import { screens as t } from "@/lib/i18n/live";
import { Button, Face } from "@/ui";
import { Strip } from "./Home";
import type { GuardView, OnAction, VerbiContext } from "./view";

/**
 * B5: a calm pause, not an alarm (docs/08 principle 10). It asks, then waits for the guardian; waiting never
 * turns into a yes on its own. The guardian's name is shown (the strip already does); payees never are.
 */
export function GuardPause({ view, ctx, onAction }: { view: GuardView; ctx: VerbiContext; onAction: OnAction }) {
  const g = ctx.guardian;
  const name = g?.name ?? t.guard.nobody;
  const guardianFace = g ? <Face name={g.name} photo={g.photo} tone={g.tone} size="xl" decorative /> : <ShieldCheck aria-hidden className="size-24" />;
  const primary = (label: string, action: Parameters<OnAction>[0]) => (
    <Button size="lg" speakOnTouch onClick={() => onAction(action)} className="w-full">
      {label}
    </Button>
  );

  const body = (() => {
    switch (view.state) {
      case "asking":
        return {
          top: <PhoneCall aria-hidden className="size-20" />,
          title: t.guard.question,
          detail: view.reasons.slice(0, 1).map((r) => ( // the rest are spoken
            <p key={r} className="text-v-sm text-pretty text-fg-2">
              {r}
            </p>
          )),
          actions: (
            <>
              <Button size="lg" variant="secondary" speakOnTouch onClick={() => onAction({ type: "answer", someoneAsked: false })} className="w-full">
                {t.guard.no}
              </Button>
              {primary(t.guard.yes, { type: "answer", someoneAsked: true })}
            </>
          ),
        };
      case "waiting":
        return {
          top: guardianFace,
          title: t.guard.waiting(name),
          detail:
            view.secondsLeft > 0 ? (
              // A quiet, labelled wait: a bare big number reads as a deadline, or as an amount.
              <p className="flex items-center gap-3 text-v-md text-fg-2 tabular-nums">
                <Clock aria-hidden className="size-10 shrink-0" strokeWidth={2.5} />
                {t.common.seconds(view.secondsLeft)}
              </p>
            ) : (
              <p className="text-v-sm text-pretty text-fg-2">{t.guard.stillWaiting}</p>
            ),
          actions: (
            <Button size="lg" variant="secondary" icon={X} speakOnTouch onClick={() => onAction({ type: "cancel" })} className="w-full">
              {t.common.cancel}
            </Button>
          ),
        };
      case "blocked":
        return {
          top: guardianFace,
          title: t.guard.blocked(name),
          detail: (
            <>
              <ShieldCheck aria-hidden className="size-16 text-good" />
              <p className="text-v-sm font-semibold text-balance">{t.common.nothingLeft}</p>
            </>
          ),
          actions: primary(t.common.done, { type: "dismiss" }),
        };
      case "allowed":
        return { top: guardianFace, title: t.guard.allowed(name), detail: null, actions: primary(t.common.continue, { type: "next" }) };
    }
  })();

  return (
    <div className="flex flex-1 flex-col">
      <Strip ctx={ctx} />
      <div className="flex flex-1 flex-col items-center gap-6 px-6 pt-8 pb-6 text-center">
        {body.top}
        <h1 className={`text-balance ${view.state === "asking" ? "text-v-md" : "text-v-lg"}`}>{body.title}</h1>
        <div className="flex flex-1 flex-col items-center justify-center gap-4">{body.detail}</div>
        <div className="flex w-full flex-col gap-3">{body.actions}</div>
      </div>
    </div>
  );
}
