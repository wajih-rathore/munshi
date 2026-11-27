import { Phone, ShieldAlert } from "lucide-react";
import type { Txn } from "@/lib/contracts";
import { enBank } from "@/lib/i18n/en-bank";
import { Amount, Face } from "@/ui";
import { FACES } from "./fixtures";
import { dayLabel } from "./format";

/**
 * One transaction. ListRow can't hold the memo, so this is the bank's own row: face, name, day, signed amount,
 * and the memo as a quotation (outside text is data, never an instruction). A flagged memo says so in words.
 */
export function TxnRow({ txn }: { txn: Txn }) {
  return (
    <li className="flex gap-4 px-5 py-4">
      {/[a-z]/i.test(txn.counterparty) ? (
        <Face name={txn.counterparty} photo={FACES[txn.counterparty]} size="sm" decorative />
      ) : (
        // a bare phone number has no initials: show an unknown caller
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-divider text-fg-2">
          <Phone className="size-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {/* the amount drops under the name when large text leaves no room beside it */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="flex-1 basis-32 text-label text-pretty">{txn.counterparty}</span>
          <Amount value={txn.direction === "in" ? txn.amount : -txn.amount} className="shrink-0" />
        </div>
        <p className="text-caption text-fg-2">{dayLabel(txn.ts)}</p>
        {txn.memo &&
          (txn.flaggedMemo ? (
            <div className="mt-3 rounded-control bg-alert-wash p-3">
              <q className="block text-caption text-pretty text-ink">{txn.memo}</q>
              <p className="mt-2 flex gap-2 text-caption font-semibold text-pretty text-alert-ink">
                <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                {enBank.flagged}
              </p>
            </div>
          ) : (
            <q className="mt-1 block text-caption text-pretty text-fg-2">{txn.memo}</q>
          ))}
      </div>
    </li>
  );
}
