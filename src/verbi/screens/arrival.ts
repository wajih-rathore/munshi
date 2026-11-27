// What a screen says when it opens, and its title (for focus and document.title). Never a payee name or
// amount: titles reach the DOM, and the engine speaks private details itself through the private channel.
import { APP_NAME } from "@/config/app";
import { en } from "@/lib/i18n/en";
import { enScreens as t } from "@/lib/i18n/en-screens";
import type { ConfirmView, VerbiContext, VerbiView } from "./view";

export const CONFIRM_TITLE: Record<ConfirmView["state"], string> = {
  readback: t.confirm.title,
  ready: t.confirm.title,
  signing: t.confirm.title,
  mismatch: t.confirm.mismatch,
  cooldown: t.confirm.cooldown,
  success: t.confirm.sent,
  failed: t.confirm.notSent,
  cancelled: t.confirm.cancelled,
};

/** `key` changes when the screen (or its stage) changes: that is when to move focus and speak `say`. */
export type Arrival = { key: string; title: string; say: string | null };

export function arrival(view: VerbiView, ctx: VerbiContext): Arrival {
  const name = ctx.guardian?.name ?? t.guard.nobody;
  switch (view.screen) {
    case "onboarding": {
      const o = t.onboarding;
      if (view.step === "passkey") {
        const say = { idle: o.passkey.arrive, creating: o.passkey.creating, done: o.passkey.done, failed: `${o.passkey.failed}. ${o.passkey.again}.` }[view.status];
        return { key: `onboarding:passkey:${view.status}`, title: o.passkey.title, say };
      }
      if (view.step === "guardian") {
        const say =
          view.pairing === "qr" ? o.guardian.arriveQr : view.pairing === "code" ? o.guardian.arriveCode(view.code) : view.pairing === "paired" ? o.guardian.arrivePaired(name) : o.guardian.arrive;
        return { key: `onboarding:guardian:${view.pairing}`, title: o.guardian.title, say };
      }
      return { key: `onboarding:${view.step}`, title: o[view.step].title, say: o[view.step].arrive };
    }
    case "home":
      return { key: "home", title: APP_NAME, say: t.home.arrive };
    case "confirm": {
      // read-back, receipt and failure reason are the engine's to speak (they carry the private details)
      const say: Partial<Record<ConfirmView["state"], string>> = t.confirm.arrive;
      return { key: `confirm:${view.state}`, title: CONFIRM_TITLE[view.state], say: say[view.state] ?? null };
    }
    case "guard": {
      const g = t.guard;
      const title = { asking: g.question, waiting: g.waiting(name), blocked: g.blocked(name), allowed: g.allowed(name) }[view.state];
      const say = { asking: g.arrive.asking, waiting: g.arrive.waiting(name), blocked: g.arrive.blocked(name), allowed: g.arrive.allowed(name) }[view.state];
      return { key: `guard:${view.state}`, title, say };
    }
    case "menu":
      return { key: "menu", title: t.menu.title, say: t.menu.arrive };
    case "scam": {
      const say = view.state === "input" || view.state === "listening" ? t.scam.arrive[view.state] : null; // the verdict is the engine's
      return { key: `scam:${view.state}`, title: t.scam.title, say };
    }
    case "settings":
      return { key: "settings", title: t.settings.title, say: t.settings.arrive };
    case "frozen":
      return { key: `frozen:${view.kind}`, title: view.kind === "locked" ? t.frozen.locked : en.status.frozen, say: t.frozen.arrive[view.kind] };
    case "amount":
      return { key: "amount", title: t.amount.title, say: t.amount.arrive };
  }
}
