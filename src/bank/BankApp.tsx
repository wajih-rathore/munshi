"use client";
import { useState } from "react";
import { Home } from "./Home";
import { SignIn } from "./SignIn";

// shortcut: module state survives client navigation (A1 ↔ A2 ↔ Verbi) but not a reload; persist it once the
// real passkey sign-in and onboarding settings land.
const session = { signedIn: false, autoOpen: false };

/** /bank: A3 sign-in until the user signs in, then A1 home. */
export function BankApp() {
  const [signedIn, setSignedIn] = useState(session.signedIn);
  const [autoOpen, setAutoOpen] = useState(session.autoOpen);
  const [justSignedIn, setJustSignedIn] = useState(false);

  if (!signedIn) {
    return (
      <SignIn
        autoOpen={autoOpen}
        onAutoOpen={(on) => setAutoOpen((session.autoOpen = on))}
        // shortcut: stub; wire to /api/passkey/login/{options,verify} with @simplewebauthn/browser when the server lands
        onSignIn={() => {
          session.signedIn = true;
          setSignedIn(true);
          setJustSignedIn(true);
        }}
      />
    );
  }
  return <Home autoOpen={autoOpen} justSignedIn={justSignedIn} />;
}
