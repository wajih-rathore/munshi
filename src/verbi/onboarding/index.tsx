"use client";
import { useEffect, useRef, useState } from "react";
import { hasPasskey, registerPasskey } from "@/bank/passkey";
import { DEMO_FACES } from "@/ui/faces";
import { saveLang, savePrefs } from "@/verbi/app/prefs";
import { setSelfVoicing } from "@/verbi/audio/tts";
import { VerbiShell } from "@/verbi/screens/VerbiShell";
import type { AudioRoute, OnboardingView, Person, VerbiAction } from "@/verbi/screens/view";
import { advance, hearingPrefs, START } from "./flow";

// Hamza is the demo guardian (docs/07 seed data); the real pairing flow replaces the fixed code.
const HAMZA: Person = { name: "Hamza", photo: DEMO_FACES.hamza };
const CODE_SHOWN_MS = 10_000; // long enough to hear the spoken code once

/**
 * First-run walkthrough: language, screen reader, welcome, how to hear, passkey, guardian, sound legend. Every step speaks itself
 * (VerbiShell) and has one primary action. The caller sets `verbi.onboarded` in `onDone`.
 */
export function VerbiOnboarding({ onDone }: { onDone: () => void }) {
  const [view, setView] = useState<OnboardingView>(START);
  const [audio, setAudio] = useState<AudioRoute>("earphones");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const apply = (action: VerbiAction) => {
    const next = advance(view, action, hasPasskey());
    if (next === "done") onDone();
    else setView(next);
  };

  // No pairing backend yet: the demo code is "entered" after a while.
  const showingCode = view.step === "guardian" && view.pairing === "code";
  useEffect(() => {
    if (!showingCode) return;
    const t = window.setTimeout(() => setView({ screen: "onboarding", step: "guardian", pairing: "paired" }), CODE_SHOWN_MS);
    return () => window.clearTimeout(t);
  }, [showingCode]);

  // Registered in the bank sign-in already: the hold is only a rehearsal. Otherwise it creates the passkey.
  const hold = async () => {
    if (hasPasskey()) return setView({ screen: "onboarding", step: "passkey", status: "done" });
    setView({ screen: "onboarding", step: "passkey", status: "creating" });
    const ok = await registerPasskey().then(() => true, () => false);
    if (alive.current) setView({ screen: "onboarding", step: "passkey", status: ok ? "done" : "failed" });
  };

  return (
    <VerbiShell
      view={view}
      ctx={{ privacy: "private", audio, guardian: view.step === "guardian" && view.pairing === "paired" ? HAMZA : null, frozen: false }}
      onAction={(a) => {
        if (a.type === "hold_complete") void hold();
        else {
          if (a.type === "set_lang") saveLang(a.lang);
          if (a.type === "set_screen_reader") setSelfVoicing(!a.on);
          if (a.type === "choose_audio") {
            setAudio(a.audio);
            savePrefs(hearingPrefs(a.audio));
          }
          apply(a);
        }
      }}
    />
  );
}
