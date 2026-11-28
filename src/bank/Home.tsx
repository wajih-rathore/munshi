"use client";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { en } from "@/lib/i18n/en";
import { enBank } from "@/lib/i18n/en-bank";
import { Amount, BankMark, Button, Face, IconLabel, ListRow, Surface, VerbiMark } from "@/ui";
import { FACES } from "./fixtures";
import { TxnRow } from "./TxnRow";
import { useBank } from "./useBank";
import { VerbiLaunch } from "./VerbiLaunch";

// In this demo the bank hands sending, bills and scanning to Verbi.
const VERBI_ACTIONS = ["send", "bill", "scan"] as const;

const TILE_LINK =
  "flex h-full flex-col items-center rounded-control px-1 py-2 transition-transform duration-(--dur-press) ease-out active:bg-divider motion-safe:active:scale-[0.96]";

/** A1: Sahulat Bank home. The night slab is the doorway into Verbi. */
export function Home({ autoOpen, justSignedIn }: { autoOpen: boolean; justSignedIn: boolean }) {
  const data = useBank();
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const slab = useRef<HTMLAnchorElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const [launch, setLaunch] = useState<{ slab: DOMRect; mark: DOMRect } | null>(null);
  const [hidden, setHidden] = useState(false);
  const [said, setSaid] = useState(""); // live-region text; the region exists empty so the change is announced

  const openVerbi = useCallback(() => {
    if (slab.current && mark.current)
      setLaunch({ slab: slab.current.getBoundingClientRect(), mark: mark.current.getBoundingClientRect() });
  }, []);

  // Plain clicks play the slab transition; modified clicks (new tab, new window) keep the link's own behaviour.
  const onVerbiClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    openVerbi();
  };

  useEffect(() => {
    heading.current?.focus(); // after sign-in or a reload, land on this screen's heading
  }, []);

  useEffect(() => {
    if (!justSignedIn || !autoOpen) return;
    const t = setTimeout(openVerbi, 800); // let the bank home register before Verbi takes over
    return () => clearTimeout(t);
  }, [justSignedIn, autoOpen, openVerbi]);

  return (
    <Surface kind="bank" className="min-h-dvh">
      <header className="bg-cobalt text-white">
        <div className="mx-auto max-w-xl px-6 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-17">
          <div className="flex min-h-14 items-center justify-between gap-4">
            <span className="flex items-center gap-3 text-title">
              <BankMark inverse size={28} />
              {en.bankName}
            </span>
            {autoOpen && (
              <span className="flex items-center gap-2 text-caption">
                <VerbiMark size={24} />
                {enBank.verbiOn}
              </span>
            )}
          </div>
          <h1 ref={heading} tabIndex={-1} className="mt-3 text-headline text-balance focus-visible:outline-white">
            {enBank.greeting(data?.summary.holderName.split(" ")[0])}
          </h1>
          <div className="mt-5 flex items-center justify-between">
            <p className="text-caption text-white/80">{enBank.balance}</p>
            <button
              type="button"
              onClick={() => {
                setHidden(!hidden);
                setSaid(hidden ? enBank.srShown : enBank.srHidden);
              }}
              className="-mr-3 inline-flex min-h-12 items-center gap-2 rounded-control px-3 text-caption font-semibold active:bg-cobalt-deep focus-visible:outline-white"
            >
              {hidden ? <Eye aria-hidden className="size-5" /> : <EyeOff aria-hidden className="size-5" />}
              {hidden ? enBank.show : enBank.hide}
              <span className="sr-only">{enBank.balanceWord}</span>
            </button>
          </div>
          <p role="status" className="sr-only">
            {said}
          </p>
          {!data ? (
            <p className="font-digits text-amount text-white/80">—</p>
          ) : hidden ? (
            <p className="font-digits text-amount">
              <span aria-hidden>{enBank.hiddenBalance}</span>
              <span className="sr-only">{enBank.srHidden}</span>
            </p>
          ) : (
            <p>
              <Amount value={data.summary.balance} size="hero" signed={false} />
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-xl px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        <Link
          ref={slab}
          href="/verbi"
          onClick={onVerbiClick}
          className="relative -mt-11 flex min-h-22 items-center gap-4 rounded-slab bg-void px-5 py-4 text-chalk transition-transform duration-(--dur-press) ease-out focus-visible:shadow-[0_0_0_3px_var(--color-white)] motion-safe:active:scale-[0.98]"
        >
          <span ref={mark}>
            <VerbiMark size={48} />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-title">{enBank.talkTitle}</span>
            <span className="text-caption text-chalk-dim">{enBank.talkDetail}</span>
          </span>
        </Link>

        <nav aria-label={enBank.quickActions} className="mt-6">
          <ul className="grid grid-cols-4 gap-2">
            {VERBI_ACTIONS.map((action) => (
              <li key={action}>
                <Link href="/verbi" onClick={onVerbiClick} className={TILE_LINK}>
                  <IconLabel action={action} />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/bank/transactions" className={TILE_LINK}>
                <IconLabel action="recent" />
              </Link>
            </li>
          </ul>
        </nav>

        {data && (
          <>
            <section aria-labelledby="people-h" className="mt-8">
              <h2 id="people-h" className="text-title">
                {enBank.people}
              </h2>
              <ul className="-mx-6 mt-4 flex gap-4 overflow-x-auto overscroll-x-contain px-6">
                {data.payees
                  .filter((p) => !p.isNew)
                  .map((p) => (
                    <li key={p.id} className="flex w-18 shrink-0 flex-col items-center gap-2 text-center">
                      <Face name={p.nickname} photo={FACES[p.nickname]} decorative />
                      <span className="line-clamp-2 text-caption font-semibold">{p.nickname}</span>
                    </li>
                  ))}
              </ul>
            </section>

            <section aria-labelledby="recent-h" className="mt-8">
              <div className="flex items-center justify-between">
                <h2 id="recent-h" className="text-title">
                  {enBank.recent}
                </h2>
                <Button variant="quiet" href="/bank/transactions" className="-mr-2">
                  {enBank.seeAll}
                </Button>
              </div>
              <ul className="mt-2 divide-y divide-divider overflow-hidden rounded-card bg-raised shadow-card">
                {data.transactions.slice(0, 4).map((t) => (
                  <TxnRow key={t.id} txn={t} />
                ))}
              </ul>
            </section>
          </>
        )}

        <section aria-labelledby="family-h" className="mt-8">
          <h2 id="family-h" className="sr-only">
            {enBank.family.title}
          </h2>
          <ul className="overflow-hidden rounded-card bg-raised shadow-card">
            <ListRow
              href="/bank/family"
              title={enBank.family.title}
              detail={enBank.family.detail}
              leading={<ShieldCheck aria-hidden className="size-6 text-primary" />}
            />
          </ul>
        </section>
      </main>

      {launch && <VerbiLaunch {...launch} onDone={() => router.push("/verbi")} />}
    </Surface>
  );
}
