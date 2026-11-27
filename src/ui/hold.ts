// Hold-to-confirm timing (docs/DESIGN.md §3.2). Pure, unit-tested; ThumbprintHold adds sound, vibration and the fill.

export const HOLD_MS = 1500;

export type HoldPhase = "idle" | "holding" | "armed" | "done";
export type HoldState = { phase: HoldPhase; startedAt: number; armed?: boolean }; // armed: this hold began armed
export type HoldEvent =
  | { type: "press"; at: number } // pointer down or Space down
  | { type: "release"; at: number } // pointer up or Space up
  | { type: "lift"; at: number } // screen-reader mode pointer up: a short touch is TalkBack's double-tap; its click decides
  | { type: "tick"; at: number } // the hold timer fired
  | { type: "cancel" } // pointercancel: the browser took the gesture; never confirms
  | { type: "activate" } // keyboard Enter / screen-reader click: arm, then confirm
  | { type: "long_press" } // screen-reader mode: TalkBack's double-tap and hold (contextmenu) signs like a full hold
  | { type: "blur" } // focus left: disarm
  | { type: "reset" };

export const HOLD_IDLE: HoldState = { phase: "idle", startedAt: 0 };
const HOLD_ARMED: HoldState = { phase: "armed", startedAt: 0 };

export function holdReducer(state: HoldState, event: HoldEvent, durationMs = HOLD_MS): HoldState {
  switch (event.type) {
    case "press":
      return state.phase === "idle" || state.phase === "armed" ? { phase: "holding", startedAt: event.at, armed: state.phase === "armed" } : state;
    case "release":
    case "lift":
    case "tick":
      if (state.phase !== "holding") return state;
      if (event.at - state.startedAt >= durationMs) return { phase: "done", startedAt: state.startedAt };
      if (event.type === "lift") return state.armed ? HOLD_ARMED : HOLD_IDLE; // back to where it was, no "Cancelled"
      return event.type === "release" ? HOLD_IDLE : state; // early release cancels; an early tick waits
    case "cancel":
      return state.phase === "holding" ? HOLD_IDLE : state;
    case "activate":
      if (state.phase === "idle") return HOLD_ARMED;
      return state.phase === "armed" ? { phase: "done", startedAt: 0 } : state;
    case "long_press":
      return state.phase === "done" ? state : { phase: "done", startedAt: 0 };
    case "blur":
      return state.phase === "armed" ? HOLD_IDLE : state;
    case "reset":
      return HOLD_IDLE;
  }
}
