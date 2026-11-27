"use client";
import type { ReactNode } from "react";
import { screens as t, strings } from "@/lib/i18n/live";
import { ACTIONS, Button, IconLabel, SpeakOnTouch, type ActionKey } from "@/ui";
import { Strip } from "./Home";
import { Pager } from "./Pager";
import type { OnAction, VerbiContext } from "./view";

// docs/DESIGN.md §5 B6. Option names only, never amounts.
const PAGES: ActionKey[][] = [
  ["balance", "recent", "send"],
  ["bill", "scan", "check"],
  ["freeze", "settings", "help"],
];

/** Title row with Back (leave this screen). */
export function Header({ title, onAction }: { title: string; onAction: OnAction }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-v-md">{title}</h1>
      <Button variant="quiet" speakOnTouch onClick={() => onAction({ type: "dismiss" })}>
        {t.common.back}
      </Button>
    </div>
  );
}

/** A screen with a strip, a title row and paged rows. Shared by the menu and settings. */
export function PagedScreen({ title, ctx, onAction, pages, page }: { title: string; ctx: VerbiContext; onAction: OnAction; pages: ReactNode[]; page?: number }) {
  return (
    <div className="flex flex-1 flex-col">
      <Strip ctx={ctx} />
      <div className="flex flex-1 flex-col gap-4 px-6 pt-4 pb-6">
        <Header title={title} onAction={onAction} />
        <Pager pages={pages} initial={page} />
      </div>
    </div>
  );
}

export const rowClass = "flex min-h-28 w-full items-center px-3";

/** B6: three big tiles per view; touch to hear, touch again (or hold) to choose. */
export function Menu({ ctx, onAction, page }: { ctx: VerbiContext; onAction: OnAction; page?: number }) {
  const pages = PAGES.map((keys, i) => (
    <ul key={i} className="flex flex-col gap-3">
      {keys.map((a) => (
        <li key={a}>
          <SpeakOnTouch label={strings.actions[a]} earcon={ACTIONS[a].earcon} onActivate={() => onAction({ type: "pick", action: a })} className={rowClass}>
            <IconLabel {...ACTIONS[a]} label={strings.actions[a]} layout="row" size="lg" />
          </SpeakOnTouch>
        </li>
      ))}
    </ul>
  ));
  return <PagedScreen title={t.menu.title} ctx={ctx} onAction={onAction} pages={pages} page={page} />;
}
