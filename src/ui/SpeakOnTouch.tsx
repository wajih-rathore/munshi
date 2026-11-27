"use client";
import type { ReactNode } from "react";
import type { EarconName } from "@/verbi/audio/earcons";
import { useSpeakOnTouch } from "./useSpeakOnTouch";

/**
 * A button that speaks its label on the first touch and acts on a second tap or a 600 ms hold
 * (docs/DESIGN.md §3.1). Keyboard and screen-reader activation act at once. The children must
 * contain the visible label (an IconLabel, usually), which also becomes the accessible name.
 */
export function SpeakOnTouch({
  label,
  onActivate,
  earcon,
  disabled,
  className = "",
  children,
}: {
  label: string;
  onActivate: () => void;
  earcon?: EarconName;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { primed, handlers } = useSpeakOnTouch({ label, onActivate, earcon, disabled });
  return (
    <button
      type="button"
      aria-disabled={disabled || undefined}
      data-primed={primed || undefined}
      className={`rounded-slab text-start transition-[background-color,transform] duration-(--dur-press) ease-out active:bg-raised motion-safe:active:scale-[0.98] aria-disabled:border-2 aria-disabled:border-line aria-disabled:text-fg-2 data-primed:outline-(length:--ring) data-primed:outline-offset-(--ring) data-primed:outline-focus data-primed:outline-solid ${className}`}
      {...handlers}
    >
      {children}
    </button>
  );
}
