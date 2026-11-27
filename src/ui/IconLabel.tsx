import type { LucideIcon } from "lucide-react";
import { ACTIONS, TILE, type ActionKey, type Tone } from "./actions";

type Identity = { action: ActionKey } | { icon: LucideIcon; label: string; tone?: Tone };

/**
 * An icon on its action tile plus a short label: never icon-only (docs/DESIGN.md §2.3).
 * Presentational: put it inside a Button-like control (SpeakOnTouch, a link) to make it act.
 * stack = label under (bank quick actions); row = label right (Verbi menu).
 */
export function IconLabel(props: Identity & { layout?: "stack" | "row"; size?: "md" | "lg"; className?: string }) {
  const { layout = "stack", size = "md", className = "" } = props;
  const { icon: Icon, label, tone = "neutral" } = "action" in props ? ACTIONS[props.action] : props;
  const tile = size === "lg" ? "size-18 [&>svg]:size-9" : "size-13 [&>svg]:size-6.5";
  return (
    <span className={`${layout === "stack" ? "inline-flex flex-col items-center gap-2 text-center" : "flex items-center gap-5"} ${className}`}>
      <span className={`grid shrink-0 place-items-center rounded-tile text-tile-ink ${TILE[tone]} ${tile}`}>
        <Icon aria-hidden />
      </span>
      <span
        className={
          layout === "stack"
            ? "max-w-24 text-caption font-semibold text-balance"
            : "font-semibold text-balance text-(length:--control-text)"
        }
      >
        {label}
      </span>
    </span>
  );
}
