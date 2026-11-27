"use client";
// The Verbi app: runs the dialogue engine against the bank API and shows it on the Verbi screens.
// One owner of speech: the engine's `say` effects. A screen's arrival line (screens/arrival.ts) is spoken only when
// the engine said nothing on that change, so nothing is said twice.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Surface } from "@/ui";
import { playEarcon, unlockAudio } from "@/verbi/audio/earcons";
import { haptic } from "@/verbi/audio/haptics";
import { cancelSpeech, getSelfVoicing, lastWordAt, setRate, speak } from "@/verbi/audio/tts";
import { createApi } from "@/verbi/client";
import { createDialogue, type CameraResult, type DialogueEvent, type Effect, type ScanMode } from "@/verbi/dialogue";
import { DevInjector } from "@/verbi/dialogue/dev";
import { arrival } from "@/verbi/screens/arrival";
import { VerbiShell } from "@/verbi/screens/VerbiShell";
import type { Person, VerbiAction } from "@/verbi/screens/view";
import { pickRecogniser, type Recogniser } from "@/verbi/speech";
import { withFreshChallenge } from "./api";
import { VerbiOnboarding } from "./onboarding";
import { getPrefs, RATE, savePrefs, subscribePrefs, type Prefs } from "./prefs";
import { TempCamera } from "./TempCamera";
import { mirrorScreen, pickEvent, toContext, toView } from "./view";

// shortcut: one demo guardian (server seed.ts); pairing is onboarding's job
const GUARDIAN: Person = { name: "Hamza", photo: "/demo/faces/hamza-akhtar.svg" };

const clip = (text: string) => text.slice(0, 500); // the console's caption limit

/** The engine, speech and the console mirror: everything that lives outside React, created once per visit. */
function createSession(baseUrl: string, prefs: Prefs) {
  const api = withFreshChallenge(createApi(baseUrl));
  // Demo-only live captions for the presenter console (docs/07 rule 5); never blocks or breaks the app.
  const mirror = (type: string, payload: unknown) => void api.postMirror(type, payload).catch(() => {});
  let spoke = false; // the engine said something in its latest step
  let heardAt = -Infinity; // last interim speech result, for the Line

  // "spoken" when the device has nothing left to say. Checked on the synth itself: Chrome drops queued utterances on
  // cancel() without an end event, so counting our own utterances would stall.
  const drained = () => {
    const s = typeof speechSynthesis === "undefined" ? null : speechSynthesis;
    if (!s?.speaking && !s?.pending) dialogue.dispatch({ type: "spoken" });
  };

  /** Every line Verbi speaks goes through here: speech, and the console caption. */
  function voice(text: string) {
    mirror("caption", { speaker: "verbi", text: clip(text) });
    void speak(text).then(() => setTimeout(drained, 50));
  }

  function onEffect(fx: Effect) {
    if (fx.type === "say") {
      spoke = true;
      voice(fx.text); // the private channel is the earphone itself; the engine already withheld what the mode forbids
    } else if (fx.type === "silence") cancelSpeech();
    else if (fx.type === "earcon") {
      playEarcon(fx.name);
      mirror("earcon", { name: fx.name });
    } else if (fx.type === "vibrate") haptic(fx.name);
  }

  const user = (text: string) => mirror("caption", { speaker: "user", text: clip(text) });
  const rec = pickRecogniser((audio) => api.stt(audio));
  const recogniser: Recogniser | undefined = rec
    ? {
        ...rec,
        start: (h) =>
          rec.start({
            ...h,
            onInterim: () => void (heardAt = performance.now()),
            onFinal(text) {
              user(text);
              h.onFinal(text);
            },
          }),
      }
    : undefined;
  const dialogue = createDialogue(api, onEffect, { initial: { privacy: prefs.privacy }, recogniser });

  return {
    api,
    dialogue,
    voice,
    mirror,
    /** Was the latest engine step spoken? Reset before each step (resetSpoke) and when read. */
    takeSpoke() {
      const was = spoke;
      spoke = false;
      return was;
    },
    resetSpoke: () => void (spoke = false),
    /** ?dev=1 utterances count as heard: captioned like speech. */
    inject(e: DialogueEvent) {
      if (e.type === "heard") user(e.text);
      dialogue.dispatch(e);
    },
    /**
     * The Line: a bump per spoken word or interim result, decaying over 300 ms (docs/DESIGN.md B2). Without either
     * (some voices send no word events) it breathes over 2 s, as the Line does on its own.
     */
    level: () => {
      const now = performance.now();
      const age = now - Math.max(heardAt, lastWordAt());
      if (age < 300) return 1 - age / 300;
      return age < 1500 ? 0.1 : 0.25 - 0.2 * Math.cos((2 * Math.PI * now) / 2000);
    },
  };
}

type Session = ReturnType<typeof createSession>;

const finishOnboarding = () => savePrefs({ onboarded: true });

/** The drop-in Verbi surface: onboarding on a new phone, then the conversation. Saved settings load in one frame. */
export function VerbiApp({ baseUrl = "/api" }: { baseUrl?: string }) {
  const prefs = useSyncExternalStore(subscribePrefs, getPrefs, () => null);
  if (!prefs) return <Surface kind="verbi" className="h-dvh">{null}</Surface>;
  if (!prefs.onboarded) return <VerbiOnboarding onDone={finishOnboarding} />;
  return <Running baseUrl={baseUrl} prefs={prefs} />;
}

function Running({ baseUrl, prefs }: { baseUrl: string; prefs: Prefs }) {
  const [session] = useState<Session>(() => createSession(baseUrl, prefs));
  const { dialogue } = session;
  const state = useSyncExternalStore(dialogue.subscribe, dialogue.getState, dialogue.getState);
  const [answered, setAnswered] = useState<string | null>(null); // guard question answered, by payment intent id

  useEffect(() => {
    const off = dialogue.subscribe(session.resetSpoke); // runs before each step's effects
    return () => {
      off();
      cancelSpeech();
    };
  }, [dialogue, session]);
  useEffect(() => () => dialogue.dispose(), [dialogue]);
  useEffect(() => setRate(RATE[prefs.rate]), [prefs.rate]);

  const ctx = toContext(state, prefs.audio, GUARDIAN);
  const view = toView(state, { answered, rate: prefs.rate, detail: prefs.detail });
  const camera = state.screen.startsWith("camera_") ? (state.screen.slice("camera_".length) as ScanMode) : null;
  const shown = view ? arrival(view, ctx) : { key: `camera:${camera}`, title: "", say: null };

  // On a new screen: speak its arrival line if the engine was silent, and tell the console mirror what it shows.
  const last = useRef({ key: "", mirror: "" });
  useEffect(() => {
    if (shown.key !== last.current.key) {
      last.current.key = shown.key;
      const spoke = session.takeSpoke();
      // confirm:ready repeats the engine's "hold the thumbprint to pay" that ends the read-back
      if (!spoke && shown.say && shown.key !== "confirm:ready" && getSelfVoicing()) session.voice(shown.say);
    }
    const screen = mirrorScreen(view, shown.title);
    const key = `${screen.state}|${screen.word ?? ""}`;
    if (key !== last.current.mirror) {
      last.current.mirror = key;
      session.mirror("screen", screen);
    }
  });

  // A cancelled payment goes back to B2 once "Cancelled" has been said (docs/DESIGN.md B3).
  const f = state.flow;
  const cancelled = f.kind === "done" && f.outcome === "cancelled" && state.phase === "idle";
  useEffect(() => {
    if (cancelled) dialogue.dispatch({ type: "dismiss" });
  }, [cancelled, dialogue]);

  function onAction(a: VerbiAction) {
    const send = dialogue.dispatch;
    switch (a.type) {
      case "talk_start":
      case "talk_end":
      case "hold_complete":
      case "dismiss":
        return send({ type: a.type });
      case "talk_toggle":
      case "voice_note": // Scam X-ray: what is heard next is the message to check
        return send({ type: state.phase === "listening" ? "talk_end" : "talk_start" });
      case "repeat":
      case "cancel":
        return send({ type: "intent", intent: { type: a.type } });
      case "menu":
        return send({ type: "open", screen: "menu" });
      case "pick":
        return send(pickEvent(a.action));
      case "amount":
        return send({ type: "choose_amount", amount: a.amount });
      case "check_text":
        return send({ type: "intent", intent: { type: "check_message", text: a.text } });
      case "answer": // "Yes, someone asked me" stops it; "No, my choice" still waits for the guardian
        if (a.someoneAsked) return send({ type: "intent", intent: { type: "cancel" } });
        return setAnswered(f.kind === "guardian" ? f.prepared.paymentIntent.id : null);
      case "set_rate":
        return savePrefs({ rate: a.rate });
      case "set_detail": // shortcut: saved, but the engine has one level of detail so far
        return savePrefs({ detail: a.detail });
      case "set_privacy":
        savePrefs({ privacy: a.privacy });
        return send({ type: "set_privacy", privacy: a.privacy });
      case "next": // guard "allowed": the engine already moved on to the confirm screen
      case "guardian": // shortcut: one demo guardian, nothing to change
      case "skip":
      case "choose_audio":
      case "pair":
        return;
    }
  }

  function onCameraResult(r: CameraResult) {
    if (r.mode !== "qr" || !r.qr.valid) return dialogue.dispatch({ type: "camera_result", result: r });
    // The bank names a P2P code from its IBAN (title fetch); if it can't answer, use what the code itself says.
    void session.api
      .resolveQr(r.qr.raw)
      .catch(() => r.qr)
      .then((qr) => dialogue.dispatch({ type: "camera_result", result: { mode: "qr", qr } }));
  }

  return (
    // The first touch unlocks Web Audio for the earcons (Chrome needs a gesture).
    <div onPointerDownCapture={() => unlockAudio()} onKeyDownCapture={() => unlockAudio()}>
      {view ? (
        <VerbiShell view={view} ctx={ctx} onAction={onAction} level={session.level} announce={false} />
      ) : (
        <TempCamera mode={camera ?? "bill"} onResult={onCameraResult} onCancel={() => dialogue.dispatch({ type: "dismiss" })} />
      )}
      <DevInjector dispatch={session.inject} onCall={state.onCall} />
    </div>
  );
}
