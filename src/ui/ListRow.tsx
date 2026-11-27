import Link from "next/link";
import type { ReactNode } from "react";

/**
 * One row of a list (payees, transactions, guardian reasons). Renders an <li>: put it in a <ul>.
 * With href or onClick the whole row is one target. For bank, guardian and console surfaces;
 * Verbi lists use SpeakOnTouch + IconLabel rows instead.
 */
export function ListRow({
  title,
  detail,
  leading,
  trailing,
  href,
  onClick,
}: {
  title: string;
  detail?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-label">{title}</span>
        {detail && <span className="block truncate text-caption text-fg-2">{detail}</span>}
      </span>
      {trailing && <span className="shrink-0 text-right">{trailing}</span>}
    </>
  );
  const row = "flex min-h-16 w-full items-center gap-4 px-6 py-3 text-left";
  const pressable = `${row} transition-colors duration-(--dur-press) active:bg-divider focus-visible:-outline-offset-(--ring)`;
  return (
    <li>
      {href ? (
        <Link href={href} className={pressable}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={pressable}>
          {body}
        </button>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}
