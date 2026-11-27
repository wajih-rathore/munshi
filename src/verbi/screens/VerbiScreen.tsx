"use client";
import { Amount } from "./Amount";
import { Confirm } from "./Confirm";
import { Frozen } from "./Frozen";
import { GuardPause } from "./GuardPause";
import { Home } from "./Home";
import { Menu } from "./Menu";
import { Onboarding } from "./Onboarding";
import { ScamXray } from "./ScamXray";
import { Settings } from "./Settings";
import type { OnAction, VerbiContext, VerbiView } from "./view";

export type VerbiScreenProps = {
  view: VerbiView;
  ctx: VerbiContext;
  onAction: OnAction;
  /** 0..1 audio level for the Line (mic RMS while listening, speech envelope while speaking). */
  level?: () => number;
};

/** Renders one view. Pure presentation: it fills its parent and reports actions; it never speaks on arrival. */
export function VerbiScreen({ view, ctx, onAction, level }: VerbiScreenProps) {
  switch (view.screen) {
    case "onboarding":
      return <Onboarding view={view} ctx={ctx} onAction={onAction} />;
    case "home":
      return <Home phase={view.phase} ctx={ctx} onAction={onAction} level={level} />;
    case "confirm":
      return <Confirm view={view} ctx={ctx} onAction={onAction} />;
    case "guard":
      return <GuardPause view={view} ctx={ctx} onAction={onAction} />;
    case "menu":
      return <Menu ctx={ctx} onAction={onAction} page={view.page} />;
    case "scam":
      return <ScamXray view={view} ctx={ctx} onAction={onAction} level={level} />;
    case "settings":
      return <Settings rate={view.rate} detail={view.detail} cameraTone={view.cameraTone} ear={view.ear} ctx={ctx} onAction={onAction} page={view.page} />;
    case "frozen":
      return <Frozen kind={view.kind} ctx={ctx} onAction={onAction} />;
    case "amount":
      return <Amount payee={view.payee} ctx={ctx} onAction={onAction} />;
  }
}
