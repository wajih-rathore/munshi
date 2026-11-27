"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { en } from "@/lib/i18n/en";
import { playEarcon, startHoldTone } from "@/verbi/audio/earcons";
import { haptic, stopHaptics } from "@/verbi/audio/haptics";
import { HOLD_IDLE, HOLD_MS, holdReducer, type HoldEvent, type HoldPhase, type HoldState } from "./hold";
import { ThumbprintGlyph } from "./ThumbprintGlyph";

const LABEL: Record<Exclude<HoldPhase, "idle">, string> = {
  holding: en.thumbprint.holding,
  armed: en.thumbprint.armed,
  done: en.thumbprint.done,
};

/**
 * Hold-to-confirm on a thumbprint (docs/DESIGN.md §3.2). Pointer: hold for `durationMs`; the fill is
 * linear, early release drains it in 200 ms. Keyboard: hold Space, or press Enter twice. The button
 * fills its wrapper, so a screen can make the whole lower half the target.
 */
export function ThumbprintHold({
  onConfirm,
  onCancel,
  disabled,
  durationMs = HOLD_MS,
  size = "lg",
  label = en.thumbprint.idle,
  className = "",
}: {
  onConfirm: () => void;
  onCancel?: () => void;
  disabled?: boolean;
  durationMs?: number;
  size?: "md" | "lg";
  /** Idle label, e.g. the guardian's "Hold to allow". */
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<HoldState>(HOLD_IDLE);
  const [said, setSaid] = useState("");
  const live = useRef({ state: HOLD_IDLE, stopTone: () => {}, timer: 0, spaceDown: false });
  const hintId = useId();

  const clear = () => {
    live.current.stopTone();
    window.clearTimeout(live.current.timer);
  };

  function send(event: HoldEvent) {
    const prev = live.current.state.phase;
    const next = holdReducer(live.current.state, event, durationMs);
    if (next === live.current.state) return;
    live.current.state = next;
    setState(next);
    if (next.phase === "holding" && prev !== "holding") {
      live.current.stopTone = startHoldTone(durationMs);
      haptic("hold");
      live.current.timer = window.setTimeout(() => send({ type: "tick", at: performance.now() }), durationMs);
    } else if (prev === "holding" && next.phase === "idle") {
      clear();
      stopHaptics();
      playEarcon("cancelled");
      setSaid(en.thumbprint.cancelled);
      onCancel?.();
    } else if (next.phase === "done") {
      clear();
      playEarcon("understood");
      setSaid(en.thumbprint.done);
      onConfirm();
    } else if (next.phase === "armed") {
      setSaid(en.thumbprint.armed);
    }
  }

  useEffect(() => {
    const l = live.current;
    return () => {
      l.stopTone();
      window.clearTimeout(l.timer);
      stopHaptics();
    };
  }, []);

  /** Pressed while not yet allowed (read-back still playing): a short buzz, nothing else. */
  const refuse = () => {
    haptic("early");
    setSaid(en.thumbprint.disabled);
  };

  const handlers = {
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      if (!e.isPrimary || e.button !== 0) return;
      if (disabled) return refuse();
      e.currentTarget.setPointerCapture(e.pointerId); // keep the hold even if the thumb slides off
      send({ type: "press", at: performance.now() });
    },
    onPointerUp: () => send({ type: "release", at: performance.now() }),
    onPointerCancel: () => send({ type: "cancel" }),
    onContextMenu: (e: MouseEvent) => e.preventDefault(), // Android long-press menu
    onKeyDown(e: KeyboardEvent) {
      if (e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      if (disabled) return refuse();
      live.current.spaceDown = true;
      send({ type: "press", at: performance.now() });
    },
    onKeyUp(e: KeyboardEvent) {
      if (e.key !== " ") return;
      e.preventDefault();
      send({ type: "release", at: performance.now() });
      window.setTimeout(() => (live.current.spaceDown = false)); // swallow the click Space would fire
    },
    onClick(e: MouseEvent) {
      // Pointer clicks (detail > 0) end a hold and mean nothing; Enter / screen-reader activation arms, then confirms.
      if (e.detail !== 0 || live.current.spaceDown || disabled) return;
      send({ type: "activate" });
    },
    onBlur: () => send({ type: "blur" }),
  };

  const phase = state.phase;
  return (
    <div className={className}>
      <button
        type="button"
        aria-disabled={disabled || undefined}
        aria-describedby={hintId}
        data-phase={phase}
        className="flex size-full touch-none flex-col items-center justify-center gap-5 rounded-slab p-4 select-none"
        {...handlers}
      >
        <ThumbprintGlyph
          size={size}
          progress={phase === "holding" || phase === "done" ? 1 : 0}
          fillMs={phase === "holding" ? durationMs : undefined}
          dashed={disabled}
        />
        <span className="flex flex-col items-center gap-1 text-center">
          <span className="font-semibold text-(length:--control-text)">{disabled ? en.thumbprint.disabled : phase === "idle" ? label : LABEL[phase]}</span>
          <span aria-hidden className={`text-(length:--control-text) text-fg-2 ${phase === "holding" ? "" : "invisible"}`}>
            {en.thumbprint.letGo}
          </span>
        </span>
        <span id={hintId} className="sr-only">
          {en.thumbprint.instructions}
        </span>
      </button>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
