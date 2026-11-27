// Gesture rules for the talk surface (docs/DESIGN.md §3.3). Pure, so the thresholds are unit-tested.

export const TALK_HOLD_MS = 200; // pressed this long: talk while held
export const SWIPE_PX = 64; // horizontal travel that counts as a swipe
export const SLOP_PX = 16; // movement a tap or a hold may have (tremor)

export type Press = { dx: number; dy: number; ms: number; talking: boolean; twoFinger: boolean };

/** Should a press still down after `ms` start talking? Not if a second finger landed or it is becoming a swipe. */
export const startsTalk = (p: Omit<Press, "talking">) =>
  !p.twoFinger && p.ms >= TALK_HOLD_MS && Math.hypot(p.dx, p.dy) < SLOP_PX;

export type Release = "repeat" | "talk_end" | "swipe_left" | "swipe_right" | "talk_toggle" | null;

/** What a finished press meant. A talk that already started always ends as a talk, so the mic never sticks. */
export function releaseOf(p: Press): Release {
  if (p.talking) return "talk_end";
  if (p.twoFinger) return "repeat";
  if (Math.abs(p.dx) >= SWIPE_PX && Math.abs(p.dx) > Math.abs(p.dy) * 1.5) return p.dx < 0 ? "swipe_left" : "swipe_right";
  if (Math.hypot(p.dx, p.dy) < SLOP_PX && p.ms < TALK_HOLD_MS) return "talk_toggle";
  return null; // a drag that was neither: ignore
}

/**
 * Does a click toggle listening? Pointer taps were handled on release, so their click is ignored. A click with no
 * pointer before it is keyboard or a screen reader (TalkBack's double-tap may report detail 1).
 */
export const clickToggles = (detail: number, afterPointer: boolean) => detail === 0 || !afterPointer;
