// The camera tone: soft pulses that rise in pitch and speed up as the page lines up, then a steady tone for
// "ready, hold still". Fed by alignment() in verbi/camera/guidance.ts. Earcon character (docs/DESIGN.md §6.1):
// a quiet sine inside 196-1050 Hz with soft edges. Browser-only at call time, like earcons.ts.
import { audioOut } from "./earcons";
import { lastWordAt } from "./tts";

const LOW_HZ = 440; // one octave up to 880, a rise anyone can hear on a phone speaker
const SLOW_GAP_MS = 900; // silence between pulses for a barely-found page
const FAST_GAP_MS = 120; // ... and for a nearly-ready one (about 5 pulses a second)
const PULSE_MS = 70;
const PULSE_PEAK = 0.12; // the hold tone's level
const STEADY_PEAK = 0.1; // a held note sounds louder than a blip, so it sits a little lower
const DUCK_GAIN = 10 ** (-12 / 20); // about 0.25: the tone sits 12 dB down while Munshi speaks
const WORD_FRESH_MS = 400; // a word boundary this recent counts as speaking (some voices set no `speaking` flag)

/** The tone's level multiplier: 1 normally, about -12 dB while Munshi is speaking so the prompts stay clear. */
export const duckGain = (speaking: boolean) => (speaking ? DUCK_GAIN : 1);

const isSpeaking = () =>
  (typeof speechSynthesis !== "undefined" && speechSynthesis.speaking) || performance.now() - lastWordAt() < WORD_FRESH_MS;

/** The tone for an alignment score: 0 = silent (no page), 1 = steady (gapMs 0), between = pulses. */
export function cameraTone(score: number): { hz: number; gapMs: number; peak: number } {
  const s = Math.min(Math.max(score, 0), 1);
  if (s === 0) return { hz: LOW_HZ, gapMs: SLOW_GAP_MS, peak: 0 };
  if (s === 1) return { hz: LOW_HZ * 2, gapMs: 0, peak: STEADY_PEAK };
  return { hz: LOW_HZ * 2 ** s, gapMs: Math.round(SLOW_GAP_MS - (SLOW_GAP_MS - FAST_GAP_MS) * s), peak: PULSE_PEAK };
}

/** Starts silent; feed it alignment scores with set(). stop() fades out and is safe to call twice. */
export function startCameraTone(): { set: (score: number) => void; stop: () => void } {
  const out = audioOut();
  if (!out) return { set: () => {}, stop: () => {} };
  const { ac, master } = out;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0, ac.currentTime);
  const duck = ac.createGain(); // its own stage, so ducking never fights the pulse envelope on `gain`
  gain.connect(duck).connect(master);
  const osc = ac.createOscillator();
  osc.connect(gain);
  osc.start();
  let score = 0, stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  // Only setTargetAtTime: it glides from wherever the level is, so no change ever clicks.
  const step = () => {
    const { hz, gapMs, peak } = cameraTone(score);
    const now = ac.currentTime, level = gain.gain;
    osc.frequency.cancelScheduledValues(now);
    osc.frequency.setTargetAtTime(hz, now, 0.04);
    level.cancelScheduledValues(now);
    if (!peak || !gapMs) {
      level.setTargetAtTime(peak, now, 0.03); // silent or steady: hold, and look again soon
      timer = setTimeout(step, 50);
      return;
    }
    level.setTargetAtTime(peak, now, 0.008);
    level.setTargetAtTime(0, now + PULSE_MS / 1000, 0.02);
    timer = setTimeout(step, PULSE_MS + gapMs);
  };
  step();
  const ducker = setInterval(() => duck.gain.setTargetAtTime(duckGain(isSpeaking()), ac.currentTime, 0.05), 100);
  return {
    set: (s) => void (score = s),
    stop: () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      clearInterval(ducker);
      const now = ac.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.015); // gone in about 60 ms
      osc.stop(now + 0.1);
    },
  };
}
