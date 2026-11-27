"use client";
import { ArrowLeft } from "lucide-react";
import { enBank } from "@/lib/i18n/en-bank";
import { Button, Surface } from "@/ui";
import { TxnRow } from "./TxnRow";
import { useBank } from "./useBank";

/** A2: the same history Verbi reads aloud, memos as quotations. */
export function Transactions() {
  const data = useBank();
  return (
    <Surface kind="bank" className="min-h-dvh">
      <main className="mx-auto max-w-xl px-6 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        <Button variant="quiet" href="/bank" icon={ArrowLeft} className="-ml-2">
          {enBank.home}
        </Button>
        <h1 className="mt-2 text-headline">{enBank.transactions}</h1>
        {data && (
          <ul className="mt-6 divide-y divide-divider overflow-hidden rounded-card bg-raised shadow-card">
            {data.transactions.map((t) => (
              <TxnRow key={t.id} txn={t} />
            ))}
          </ul>
        )}
      </main>
    </Surface>
  );
}
