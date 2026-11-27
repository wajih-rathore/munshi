// The engine, speech and the console mirror, outside React (VerbiApp renders it). One owner of speech: the engine's
// `say` effects, except where the camera screen speaks its own lines.
import { playEarcon } from "@/verbi/audio/earcons";
import { haptic } from "@/verbi/audio/haptics";
import { cancelSpeech, lastWordAt, speak } from "@/verbi/audio/tts";
import type { VerbiApi } from "@/verbi/client";
import { createDialogue, type CameraResult, type DialogueEvent, type Effect, type PrivacyMode } from "@/verbi/dialogue";
import { pickRecogniser, type Recogniser } from "@/verbi/speech";

const clip = (text: string) => text.slice(0, 500); // the console's caption limit

/** The engine, speech and the console mirror: everything that lives outside React, created once per visit. */
export function createSession(api: VerbiApi, privacy: PrivacyMode) {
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

  // The camera screen speaks its own entry line and read-back: drop the engine's copies (says in the step that opens
  // the camera, and the first say of the hand-over step).
  let mute = 0;
  let handingOver = false;

  function onEffect(fx: Effect) {
    if (fx.type === "navigate" && fx.screen.startsWith("camera_")) mute = Infinity;
    if (fx.type === "say" && mute > 0) mute--;
    else if (fx.type === "say") {
      spoke = true;
      voice(fx.text); // the private channel is the earphone itself; the engine already withheld what the mode forbids
    } else if (fx.type === "silence") cancelSpeech();
    else if (fx.type === "earcon") {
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
  const dialogue = createDialogue(api, onEffect, { initial: { privacy }, recogniser });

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
      mute = handingOver ? 1 : 0;
      handingOver = false;
    },
    /** A camera result; `spokenByCamera`: the camera screen already said its read-back. */
    handOver(result: CameraResult, spokenByCamera: boolean) {
      handingOver = spokenByCamera;
      dialogue.dispatch({ type: "camera_result", result });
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
