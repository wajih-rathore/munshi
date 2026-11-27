// Brand marks. Decorative: always shown next to the written name, so they are aria-hidden.

/** Sahulat Bank: one cobalt glaze tile with a white inlaid diamond. `inverse` for the cobalt header. */
export function BankMark({ size = 24, inverse }: { size?: number; inverse?: boolean }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className="shrink-0">
      <rect width="24" height="24" rx="6" className={inverse ? "fill-white" : "fill-cobalt"} />
      <path d="M12 4.5 19.5 12 12 19.5 4.5 12Z" className={inverse ? "fill-cobalt" : "fill-white"} />
      <path d="M12 9 15 12 12 15 9 12Z" className={inverse ? "fill-white" : "fill-cobalt"} />
    </svg>
  );
}

/** Verbi: a piece of the night with the user's yellow line (B2's Line in miniature). */
export function VerbiMark({ size = 40 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 40 40" className="shrink-0">
      <rect width="40" height="40" rx="10" className="fill-void" />
      <rect x="8" y="17" width="24" height="6" rx="3" className="fill-signal" />
    </svg>
  );
}
