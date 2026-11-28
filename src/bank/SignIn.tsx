"use client";
import { Fingerprint } from "lucide-react";
import { useEffect, useRef } from "react";
import { en } from "@/lib/i18n/en";
import { enBank } from "@/lib/i18n/en-bank";
import { enOnboarding } from "@/lib/i18n/en-onboarding";
import { BankMark, Button, Surface, VerbiMark } from "@/ui";

/** A3: sign-in. The bank's mark on cobalt, one passkey button in the thumb zone, and the auto-open choice. */
export function SignIn({
  autoOpen,
  onAutoOpen,
  onSignIn,
  busy,
  error,
}: {
  autoOpen: boolean;
  onAutoOpen: (on: boolean) => void;
  onSignIn: () => void;
  busy: boolean;
  error: string | null;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []); // TalkBack starts at the screen's heading

  return (
    <Surface kind="bank" className="flex min-h-dvh flex-col bg-cobalt">
      <main className="flex flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 pt-[env(safe-area-inset-top)] text-white">
          <BankMark inverse size={72} />
          <p className="text-headline">{en.bankName}</p>
        </div>
        <section
          aria-labelledby="signin-h"
          className="rounded-t-slab bg-raised px-6 pt-8 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] shadow-sheet"
        >
          <div className="mx-auto flex max-w-md flex-col">
            <h1 id="signin-h" ref={heading} tabIndex={-1} className="text-headline">
              {enBank.signIn.title}
            </h1>
            <p className="mt-1 text-body text-fg-2">{enBank.signIn.detail}</p>
            <label className="mt-6 flex min-h-14 cursor-pointer items-center gap-4 text-label">
              <input
                type="checkbox"
                checked={autoOpen}
                onChange={(e) => onAutoOpen(e.target.checked)}
                className="size-6 shrink-0 cursor-pointer"
              />
              <VerbiMark size={32} />
              {enBank.signIn.autoOpen}
            </label>
            <p role="status" className="sr-only">
              {busy ? enOnboarding.passkey.signingIn : ""}
            </p>
            {error && (
              <p role="alert" className="mt-4 text-body text-stop">
                {error}
              </p>
            )}
            <Button size="lg" icon={Fingerprint} onClick={onSignIn} disabled={busy} className="mt-4 w-full">
              {busy ? enOnboarding.passkey.signingIn : error ? enOnboarding.passkey.retry : enBank.signIn.button}
            </Button>
          </div>
        </section>
      </main>
    </Surface>
  );
}
