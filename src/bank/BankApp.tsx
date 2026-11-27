"use client";
import { useEffect, useState } from "react";
import { enOnboarding } from "@/lib/i18n/en-onboarding";
import { Home } from "./Home";
import { signInWithPasskey } from "./passkey";
import { SignIn } from "./SignIn";

const KEY = "verbi.bank.session"; // sessionStorage: survives a reload, ends with the tab
type Session = { signedIn: boolean; autoOpen: boolean };

/** /bank: A3 sign-in until the user signs in with a passkey, then A1 home. */
export function BankApp() {
  const [session, setSession] = useState<Session | null>(null); // null until sessionStorage is read (client only)
  const [justSignedIn, setJustSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage exists only on the client
    setSession(JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? { signedIn: false, autoOpen: false });
  }, []);

  if (!session) return null;
  const update = (next: Session) => {
    sessionStorage.setItem(KEY, JSON.stringify(next));
    setSession(next);
  };
  if (!session.signedIn) {
    return (
      <SignIn
        autoOpen={session.autoOpen}
        onAutoOpen={(autoOpen) => update({ ...session, autoOpen })}
        busy={busy}
        error={error}
        onSignIn={async () => {
          setBusy(true);
          setError(null);
          try {
            await signInWithPasskey();
            setJustSignedIn(true);
            update({ ...session, signedIn: true });
          } catch {
            setError(enOnboarding.passkey.failed);
          } finally {
            setBusy(false);
          }
        }}
      />
    );
  }
  return <Home autoOpen={session.autoOpen} justSignedIn={justSignedIn} />;
}
