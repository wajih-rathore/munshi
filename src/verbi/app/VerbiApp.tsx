"use client";
// The Verbi app: runs the dialogue engine (session.ts) against the bank API and shows it on the Verbi screens.
// A screen's arrival line (screens/arrival.ts) is spoken only when the engine said nothing on that change, so nothing
// is said twice.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { enScreens } from "@/lib/i18n/en-screens";
import { langProps } from "@/lib/i18n/live";
import { Surface } from "@/ui";
import { GuardianSchema } from "@/lib/guardian";
import { DEMO_FACES, faceUrl } from "@/ui/faces";
import { calibrate, savedEarSide } from "@/verbi/audio/ear/calibration";
import { useAtEar } from "@/verbi/audio/ear/detector";
import { unlockAudio } from "@/verbi/audio/earcons";
import { cancelSpeech, getSelfVoicing, setRate, setSelfVoicing } from "@/verbi/audio/tts";
import { createApi } from "@/verbi/client";
import { SummarySchema } from "@/verbi/client/schemas";
import type { CameraResult, ScanMode } from "@/verbi/dialogue";
import { DevInjector } from "@/verbi/dialogue/dev";
import { arrival } from "@/verbi/screens/arrival";
import { CameraScreen } from "@/verbi/screens/camera/CameraScreen";
import { EarCover } from "@/verbi/screens/EarCover";
import { VerbiShell } from "@/verbi/screens/VerbiShell";
import type { Person, VerbiAction } from "@/verbi/screens/view";
import { withFreshChallenge } from "./api";
import { VerbiOnboarding } from "@/verbi/onboarding";
import { getPrefs, RATE, saveLang, savePrefs, subscribePrefs, type Prefs } from "./prefs";
import { createSession, type Session } from "./session";
import { mirrorScreen, pickEvent, toContext, toView } from "./view";

// Wajih until the guardian is set in the bank app (GET /api/account/guardian; server seed.ts holds the default)
const DEMO_GUARDIAN: Person = { name: "Wajih", photo: DEMO_FACES.wajih };

const finishOnboarding = () => savePrefs({ onboarded: true });

/** The drop-in Verbi surface: onboarding on a new phone, then the conversation. Saved settings load in one frame. */
export function VerbiApp({ baseUrl = "/api" }: { baseUrl?: string }) {
  const prefs = useSyncExternalStore(subscribePrefs, getPrefs, () => null);
  if (!prefs) return <Surface kind="verbi" className="h-dvh">{null}</Surface>;
  if (!prefs.onboarded) return <VerbiOnboarding onDone={finishOnboarding} />;
  return <Running baseUrl={baseUrl} prefs={prefs} />;
}

function Running({ baseUrl, prefs }: { baseUrl: string; prefs: Prefs }) {
  const [session] = useState<Session>(() =>
    createSession(withFreshChallenge(createApi(baseUrl)), prefs.privacy, prefs.ear && savedEarSide() !== null),
  );
  const { dialogue } = session;
  const state = useSyncExternalStore(dialogue.subscribe, dialogue.getState, dialogue.getState);
  const [answered, setAnswered] = useState<string | null>(null); // guard question answered, by payment intent id
  const [guardian, setGuardian] = useState(DEMO_GUARDIAN);
  useEffect(() => {
    fetch(`${baseUrl}/bank/summary`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const s = SummarySchema.safeParse(data);
        if (s.success && s.data.frozen) dialogue.dispatch({ type: "set_frozen", frozen: true });
      })
      .catch(() => {}); // no server: stays unfrozen
  }, [baseUrl, dialogue]);
  useEffect(() => {
    fetch(`${baseUrl}/account/guardian`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const g = GuardianSchema.safeParse(data);
        if (g.success) setGuardian({ name: g.data.name, photo: faceUrl(g.data.face) });
      })
      .catch(() => {}); // no server: the demo guardian stays
  }, [baseUrl]);

  useEffect(() => {
    const off = dialogue.subscribe(session.resetStep);
    return () => {
      off();
      cancelSpeech();
    };
  }, [dialogue, session]);
  useEffect(() => () => dialogue.dispose(), [dialogue]);
  useEffect(() => setRate(RATE[prefs.rate]), [prefs.rate]);

  // Ear mode (Settings, off by default): private lines wait for the phone to be at the ear.
  const atEar = useAtEar(prefs.ear);
  useEffect(() => session.setAtEar(atEar), [session, atEar]);
  const ear = useSyncExternalStore(session.subscribeEar, session.earState, session.earState);
  const heard = useSyncExternalStore(session.subscribeHeard, session.heard, session.heard);

  const ctx = toContext(state, prefs.audio, guardian);
  const view = toView(state, { answered, rate: prefs.rate, detail: prefs.detail, cameraTone: prefs.cameraTone, ear: prefs.ear });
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
      case "unfreeze":
        return send({ type: "heard", text: "unfreeze" });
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
      case "set_camera_tone":
        return savePrefs({ cameraTone: a.on });
      case "set_ear":
        if (!a.on) {
          savePrefs({ ear: false });
          return send({ type: "set_ear", on: false });
        }
        // Turned on: the one-time check finds the earpiece channel, or says why this phone needs earphones.
        return void calibrate(unlockAudio(), session.voice).then((side) => {
          if (!side) return;
          savePrefs({ ear: true });
          send({ type: "set_ear", on: true });
          void session.voice(enScreens.settings.ear.ready);
        });
      case "set_lang":
        saveLang(a.lang);
        return send({ type: "set_lang", lang: a.lang });
      case "set_screen_reader":
        return setSelfVoicing(!a.on);
      case "next": // guard "allowed": the engine already moved on to the confirm screen
      case "guardian": // shortcut: one demo guardian, nothing to change
      case "skip":
      case "choose_audio":
      case "pair":
        return;
    }
  }

  function onCameraResult(r: CameraResult) {
    if (r.mode !== "qr") return session.handOver(r, true);
    // The bank names a P2P code from its IBAN (title fetch); if it can't answer, use what the code itself says.
    // When the bank adds a name the code lacked, the engine says it: the camera could only say "no name".
    void session.api
      .resolveQr(r.qr.raw)
      .catch(() => r.qr)
      .then((qr) => session.handOver({ mode: "qr", qr }, !!r.qr.payeeName || !qr.payeeName));
  }

  return (
    // The first touch unlocks Web Audio for the earcons (Chrome needs a gesture).
    <div onPointerDownCapture={() => unlockAudio()} onKeyDownCapture={() => unlockAudio()}>
      {view ? (
        <VerbiShell view={view} ctx={ctx} onAction={onAction} level={session.level} announce={false} />
      ) : (
        <CameraScreen
          mode={camera ?? "bill"}
          tone={prefs.cameraTone && ctx.privacy !== "quiet"}
          onResult={onCameraResult}
          onCancel={() => dialogue.dispatch({ type: "dismiss" })}
        />
      )}
      {ear !== "off" && <EarCover playing={ear === "playing"} onCancel={() => onAction({ type: "cancel" })} />}
      {/* Screen-reader mode: what Munshi says, for TalkBack to read. Rendered empty first, like every live region. */}
      <div className="sr-only" {...langProps()}>
        <p role="status">{heard.urgent ? "" : heard.text}</p>
        <p aria-live="assertive" aria-atomic="true">
          {heard.urgent ? heard.text : ""}
        </p>
      </div>
      <DevInjector dispatch={session.inject} onCall={state.onCall} />
    </div>
  );
}
