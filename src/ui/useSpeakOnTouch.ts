"use client";
// Touch to hear, hold to do (docs/DESIGN.md §3.1). Shared by SpeakOnTouch and Button.
import { useId, useRef, useSyncExternalStore, type MouseEvent, type PointerEvent } from "react";
import { playEarcon, type EarconName } from "@/verbi/audio/earcons";
import { haptic } from "@/verbi/audio/haptics";
import { getSelfVoicing, speak, subscribeSelfVoicing } from "@/verbi/audio/tts";
import { clickOutcome } from "./touch";

const HOLD_TO_ACT_MS = 600;

// Only one control is primed at a time; touching another moves it. Nothing expires on a timer.
let primedId: string | null = null;
const primedListeners = new Set<() => void>();
const subscribePrimed = (l: () => void) => (primedListeners.add(l), () => void primedListeners.delete(l));
function setPrimed(id: string | null) {
  primedId = id;
  primedListeners.forEach((l) => l());
}

/** Speak a label the Verbi way: its sound first, the words 80 ms after it ends. */
export function announceLabel(label: string, earcon: EarconName) {
  const ms = playEarcon(earcon);
  window.setTimeout(() => void speak(label, { interrupt: true }), ms + 80);
}

export function useSpeakOnTouch({
  label,
  onActivate,
  earcon = "neutral",
  disabled,
  enabled = true,
}: {
  label: string;
  onActivate?: () => void;
  earcon?: EarconName;
  disabled?: boolean;
  enabled?: boolean;
}) {
  const id = useId();
  const selfVoicing = useSyncExternalStore(subscribeSelfVoicing, getSelfVoicing, () => true);
  const primed = useSyncExternalStore(subscribePrimed, () => primedId === id, () => false);
  const touchToHear = enabled && selfVoicing;
  const timer = useRef<number | undefined>(undefined);
  const seq = useRef({ fromPointer: false, wasPrimed: false, held: false });

  const activate = () => {
    setPrimed(null);
    haptic("activate");
    onActivate?.();
  };
  const endPress = () => window.clearTimeout(timer.current);

  return {
    primed: touchToHear && primed,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (!touchToHear || disabled || !e.isPrimary) return;
        seq.current = { fromPointer: true, wasPrimed: primedId === id, held: false };
        if (primedId !== id) {
          setPrimed(id);
          announceLabel(label, earcon);
        }
        timer.current = window.setTimeout(() => {
          seq.current.held = true;
          activate();
        }, HOLD_TO_ACT_MS);
      },
      onPointerUp: endPress,
      onPointerCancel: endPress,
      onPointerLeave: endPress,
      onClick(e: MouseEvent<HTMLElement>) {
        if (disabled) return;
        const outcome = clickOutcome({
          selfVoicing: touchToHear,
          detail: e.detail,
          fromPointer: seq.current.fromPointer,
          wasPrimed: seq.current.wasPrimed,
          heldToActivate: seq.current.held,
        });
        seq.current = { fromPointer: false, wasPrimed: false, held: false };
        if (outcome !== "activate") return;
        if (touchToHear) activate();
        else onActivate?.();
      },
    },
  };
}
