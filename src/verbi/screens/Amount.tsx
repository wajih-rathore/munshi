"use client";
import { enScreens as t } from "@/lib/i18n/en-screens";
import { CashCounter, Face } from "@/ui";
import { Strip } from "./Home";
import type { OnAction, Person, VerbiContext } from "./view";

/** The amount fallback when speech fails: "count it like cash" (docs/08 principle 7). The total shows only in Open mode. */
export function Amount({ payee, ctx, onAction }: { payee?: Person; ctx: VerbiContext; onAction: OnAction }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Strip ctx={ctx} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-6 pt-4 pb-6">
        {/* No Back here: the thumb zone is the cash tray; system Back and "cancel" leave (docs/DESIGN.md §3.3). */}
        <div className="flex items-center gap-4">
          {payee && <Face name={payee.name} photo={payee.photo} tone={payee.tone} size="md" decorative />}
          <h1 className="text-v-md">{t.amount.title}</h1>
        </div>
        <CashCounter hideTotal={ctx.privacy !== "open"} onDone={(amount) => onAction({ type: "amount", amount })} />
      </div>
    </div>
  );
}
