"use client";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { EarconName } from "@/verbi/audio/earcons";
import { useSpeakOnTouch } from "./useSpeakOnTouch";

export type ButtonVariant = "primary" | "secondary" | "quiet";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "px-6 bg-primary text-on-primary active:bg-primary-press",
  secondary: "px-6 border-2 border-fg text-fg active:bg-raised",
  quiet: "px-2 text-fg underline decoration-2 underline-offset-4 active:bg-raised",
};

const BASE =
  "inline-flex items-center justify-center gap-3 rounded-(--control-radius) py-3 text-center font-semibold leading-tight text-balance text-(length:--control-text) transition-[transform,background-color] duration-(--dur-press) ease-out motion-safe:active:scale-[0.98] aria-disabled:border-2 aria-disabled:border-line aria-disabled:bg-transparent aria-disabled:text-fg-2 aria-disabled:active:scale-100 data-primed:outline-(length:--ring) data-primed:outline-offset-(--ring) data-primed:outline-focus data-primed:outline-solid";

/**
 * The one button. The label is required text: there are no icon-only buttons (docs/DESIGN.md §4).
 * `href` renders a link (no touch-to-hear on links). `speakOnTouch` turns on touch to hear, hold to do.
 */
export function Button({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  href,
  onClick,
  disabled,
  speakOnTouch,
  earcon,
  expanded,
  className = "",
}: {
  children: string;
  variant?: ButtonVariant;
  size?: "md" | "lg";
  icon?: LucideIcon;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  speakOnTouch?: boolean;
  earcon?: EarconName;
  /** For disclosure toggles (aria-expanded). */
  expanded?: boolean;
  className?: string;
}) {
  const { primed, handlers } = useSpeakOnTouch({ label: children, onActivate: onClick, earcon, disabled, enabled: !!speakOnTouch });
  const classes = `${BASE} ${VARIANT[variant]} ${size === "lg" ? "min-h-reach" : "min-h-(--control-h)"} ${className}`;
  const content = (
    <>
      {Icon && <Icon aria-hidden className="size-[1.2em] shrink-0" />}
      {children}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    // aria-disabled, not disabled: the button stays focusable and can explain itself
    <button
      type="button"
      aria-disabled={disabled || undefined}
      aria-expanded={expanded}
      data-primed={primed || undefined}
      className={classes}
      {...handlers}
    >
      {content}
    </button>
  );
}
