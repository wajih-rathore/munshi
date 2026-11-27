"use client";
import { useRef, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { screens as t } from "@/lib/i18n/live";
import { getSelfVoicing, subscribeSelfVoicing } from "@/verbi/audio/tts";
import { TALK_HOLD_MS, clickToggles, releaseOf, startsTalk } from "./gestures";
import type { OnAction } from "./view";

/**
 * The whole-screen talk target (docs/DESIGN.md §3.3): hold to talk, tap to toggle, two-finger tap to repeat,
 * horizontal swipe for the menu. Keyboard and screen-reader activation toggle listening. In screen-reader mode it
 * is named "Talk": TalkBack's double-tap anywhere on it starts listening, and again stops.
 */
export function TalkSurface({ label, onAction, className = "", children }: { label: string; onAction: OnAction; className?: string; children?: ReactNode }) {
  const selfVoicing = useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const press = useRef({ x: 0, y: 0, t: 0, dx: 0, dy: 0, talking: false, twoFinger: false, timer: 0, pointers: new Set<number>(), afterPointer: false });

  function down(e: PointerEvent<HTMLButtonElement>) {
    const p = press.current;
    p.pointers.add(e.pointerId);
    if (p.pointers.size > 1) {
      p.twoFinger = true;
      return window.clearTimeout(p.timer);
    }
    e.currentTarget.setPointerCapture(e.pointerId); // a talking thumb may slide; keep the hold
    Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, dy: 0, talking: false, twoFinger: false, afterPointer: true });
    p.timer = window.setTimeout(() => {
      if (!startsTalk({ dx: p.dx, dy: p.dy, ms: TALK_HOLD_MS, twoFinger: p.twoFinger })) return;
      p.talking = true;
      onAction({ type: "talk_start" });
    }, TALK_HOLD_MS);
  }

  function up(e: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const p = press.current;
    if (!p.pointers.delete(e.pointerId) || p.pointers.size) return; // wait for the last finger
    window.clearTimeout(p.timer);
    const r = releaseOf({ dx: p.dx, dy: p.dy, ms: e.timeStamp - p.t, talking: p.talking, twoFinger: p.twoFinger });
    p.talking = false;
    if (r === "talk_end") onAction({ type: "talk_end" });
    else if (cancelled) return;
    else if (r === "repeat") onAction({ type: "repeat" });
    else if (r === "swipe_left" || r === "swipe_right") onAction({ type: "menu" });
    else if (r === "talk_toggle") onAction({ type: "talk_toggle" });
  }

  return (
    <button
      type="button"
      aria-label={selfVoicing ? label : t.home.talk}
      className={`touch-none select-none ${className}`}
      onPointerDown={down}
      onPointerMove={(e) => {
        if (!e.isPrimary) return;
        press.current.dx = e.clientX - press.current.x;
        press.current.dy = e.clientY - press.current.y;
      }}
      onPointerUp={(e) => up(e)}
      onPointerCancel={(e) => up(e, true)}
      onContextMenu={(e) => e.preventDefault()} // Android long-press menu
      onClick={(e) => {
        const afterPointer = press.current.afterPointer; // pointer taps are handled on release
        press.current.afterPointer = false;
        if (clickToggles(e.detail, afterPointer)) onAction({ type: "talk_toggle" });
      }}
    >
      {children}
    </button>
  );
}
