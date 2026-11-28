// The engine, speech and the console mirror, outside React (VerbiApp renders it). One owner of speech: the engine's
// `say` effects, except where the camera screen speaks its own lines.
import { enDialogue as t } from "@/lib/i18n/en-dialogue";
import { currentLang } from "@/lib/i18n/lang";
import { savedEarSide } from "@/verbi/audio/ear/calibration";
import { EAR } from "@/verbi/audio/ear/detector";
import { playClips } from "@/verbi/audio/ear/playback";
import { audioOut, playEarcon } from "@/verbi/audio/earcons";
import { haptic } from "@/verbi/audio/haptics";
import { cancelSpeech, getSelfVoicing, lastWordAt, speak, speechIdle } from "@/verbi/audio/tts";
import type { VerbiApi } from "@/verbi/client";
import { createDialogue, type CameraResult, type DialogueEvent, type Effect, type PrivacyMode } from "@/verbi/dialogue";
import { pickRecogniser, type Recogniser } from "@/verbi/speech";

const clip = (text: string) => text.slice(0, 500); // the console's caption limit
const ANNOUNCE_AFTER_MS = 250; // screen-reader mode: after the arrival focus move (to confirm on a phone, #30)

/** The engine, speech and the console mirror: everything that lives outside React, created once per visit. */
export function createSession(api: VerbiApi, privacy: PrivacyMode, ear = false) {
  // Demo-only live captions for the presenter console (docs/07 rule 5); never blocks or breaks the app.
  const mirror = (type: string, payload: unknown) => void api.postMirror(type, payload).catch(() => {});
  let spoke = false; // the engine said something in its latest step
  let heardAt = -Infinity; // last interim speech result, for the Line

  // "spoken" when the device has nothing left to say. Checked on the synth itself: Chrome drops queued utterances on
  // cancel() without an end event, so counting our own utterances would stall.
  const drained = () => {
    const s = typeof speechSynthesis === "undefined" ? null : speechSynthesis;
    if (!s?.speaking && !s?.pending && speechIdle() && !line) dialogue.dispatch({ type: "spoken", listen: getSelfVoicing() }); // not with TalkBack: its reading time is unknown, the mic would hear it
  };

  // Screen-reader mode: Munshi's lines go to TalkBack through live regions (VerbiApp renders them), never to speech.
  // Lines close together are read as one; after the warning sound (the scam pause) they go to the assertive region.
  let heard = { text: "", urgent: false, n: 0 };
  let lines: string[] = [];
  let urgent = false;
  let warned = false; // the current step played the warning sound
  const heardListeners = new Set<() => void>();

  function announce(text: string) {
    // Published a moment later, so TalkBack reads the new screen's heading (focused on arrival) first.
    if (!lines.length)
      setTimeout(() => {
        const n = heard.n + 1;
        heard = { text: lines.join(" ") + (n % 2 ? "" : " "), urgent, n }; // so a repeated line is still a change
        lines = [];
        urgent = false;
        heardListeners.forEach((l) => l());
      }, ANNOUNCE_AFTER_MS);
    lines.push(text);
    urgent ||= warned;
  }

  /** Every line Verbi speaks goes through here: speech, and the console caption. Resolves when it has been said. */
  function voice(text: string) {
    mirror("caption", { speaker: "verbi", text: clip(text) });
    if (!getSelfVoicing()) {
      announce(text);
      setTimeout(drained, 50);
      return Promise.resolve(); // shortcut: TalkBack's reading time is unknown; the engine moves on at once
    }
    const said = speak(text);
    void said.then(() => setTimeout(drained, 50));
    return said;
  }

  // Ear mode: a private line waits for the phone to be at the ear, plays there from recorded clips, and stops when
  // the phone is lowered (raising it again starts the line over). Lines said meanwhile wait behind it, so "hold the
  // thumbprint" comes after the read-back.
  let atEar = false;
  let line: { clips: string[]; stop?: () => void } | null = null;
  let after: string[] = [];
  const earListeners = new Set<() => void>();
  const earChanged = () => earListeners.forEach((l) => l());

  function playLine() {
    const out = audioOut();
    const side = savedEarSide();
    // shortcut: without Web Audio (not unlocked yet) or a calibration the line keeps waiting; Cancel still works
    if (!line || line.stop || !out || !side) return;
    const current = line;
    const playing = playClips(out.ac, current.clips, side, EAR.volume);
    current.stop = playing.stop;
    earChanged();
    void playing.done.then((played) => {
      if (line !== current) return; // dropped or replaced meanwhile
      current.stop = undefined;
      if (played) {
        line = null;
        const next = after;
        after = [];
        next.forEach(voice);
        drained();
      }
      earChanged();
    });
  }

  function sayAtEar(clips: string[]) {
    mirror("caption", { speaker: "verbi", text: t.spokenAtEar });
    line?.stop?.();
    line = { clips };
    earChanged();
    if (atEar) playLine();
    else void voice(t.holdToEar);
  }

  function dropEarLine() {
    if (!line) return;
    line.stop?.();
    line = null;
    after = [];
    earChanged();
  }

  // The camera screen speaks its own entry line and read-back: drop the engine's copies (says in the step that opens
  // the camera, and the first say of the hand-over step).
  let mute = 0;
  let handingOver = false;

  function onEffect(fx: Effect) {
    if (fx.type === "navigate" && fx.screen.startsWith("camera_")) mute = Infinity;
    if (fx.type === "say" && mute > 0) mute--;
    else if (fx.type === "say") {
      spoke = true;
      if (fx.ear) sayAtEar(fx.ear);
      else if (line) after.push(fx.text);
      else voice(fx.text); // the private channel is the earphone itself; the engine already withheld what the mode forbids
    } else if (fx.type === "silence") {
      cancelSpeech();
      dropEarLine();
    }
    else if (fx.type === "earcon") {
      if (fx.name === "warning") warned = true;
      playEarcon(fx.name);
      mirror("earcon", { name: fx.name });
    } else if (fx.type === "vibrate") haptic(fx.name);
  }

  const user = (text: string) => mirror("caption", { speaker: "user", text: clip(text) });
  const rec = pickRecogniser((audio, lang) => api.stt(audio, lang));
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
  const dialogue = createDialogue(api, onEffect, { initial: { privacy, ear, lang: currentLang() }, recogniser });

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
    /** Runs before each step's effects. */
    resetStep() {
      spoke = false;
      warned = false;
      mute = handingOver ? 1 : 0;
      handingOver = false;
    },
    /** A camera result; `spokenByCamera`: the camera screen already said its read-back. */
    handOver(result: CameraResult, spokenByCamera: boolean) {
      handingOver = spokenByCamera;
      dialogue.dispatch({ type: "camera_result", result });
    },
    /** Ear mode: the phone is (or is no longer) at the ear. */
    setAtEar(v: boolean) {
      atEar = v;
      if (v) playLine();
      else line?.stop?.();
    },
    /** For useSyncExternalStore: what the live regions say in screen-reader mode (assertive when `urgent`). */
    heard: () => heard,
    subscribeHeard(listener: () => void) {
      heardListeners.add(listener);
      return () => void heardListeners.delete(listener);
    },
    /** For useSyncExternalStore: is a private line waiting for the ear, or playing there? */
    earState: (): "off" | "waiting" | "playing" => (!line ? "off" : line.stop ? "playing" : "waiting"),
    subscribeEar(listener: () => void) {
      earListeners.add(listener);
      return () => void earListeners.delete(listener);
    },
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

export type Session = ReturnType<typeof createSession>;
