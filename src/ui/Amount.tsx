import { en } from "@/lib/i18n/en";

/**
 * A PKR amount in the digits face. Signed (default): "−Rs 2,000" / "+Rs 60,000", direction carried by
 * the sign and words; only credits are green, debits are never red (docs/DESIGN.md §1).
 * `signed={false}` for a balance or an amount being asked about: no sign, no colour.
 */
export function Amount({
  value,
  size = "row",
  signed = true,
  className = "",
}: {
  value: number;
  size?: "row" | "hero";
  signed?: boolean;
  className?: string;
}) {
  const credit = signed && value > 0;
  const sr = !signed ? en.money.spokenGrouped(value) : credit ? en.money.srIn(value) : en.money.srOut(value);
  return (
    <span className={`font-digits tabular-nums ${size === "hero" ? "text-amount" : "text-label"} ${credit ? "text-good" : ""} ${className}`}>
      <span aria-hidden>
        {signed && (credit ? "+" : value < 0 ? "−" : "")}
        {en.money.rs(value)}
      </span>
      <span className="sr-only">{sr}</span>
    </span>
  );
}
