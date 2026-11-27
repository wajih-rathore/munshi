// Earcons synthesised with Web Audio (no audio files). Recipes: docs/DESIGN.md §6.1–6.2.
// Browser-only at call time; importing on the server is safe (nothing runs at import).

type Tone = {
  f: number; // start frequency, Hz
  to?: number; // exponential glide target, Hz
  at: number; // start, ms
  dur: number; // length, ms
  peak: number; // 0..1
  attack?: number; // ms
  wave?: OscillatorType; // default sine
  octave?: number; // level of a second oscillator at 2×f, relative to peak
};

const t = (wave: OscillatorType, f: number, at: number, dur: number, peak: number, attack = 5, more: Partial<Tone> = {}): Tone => ({
  wave, f, at, dur, peak, attack, ...more,
});

const ALERT_TRIAD = [587, 740, 880].map((f, i) => t("triangle", f, i * 160, 140, 0.35, 8));

export const EARCONS = {
  listenStart: [t("sine", 440, 0, 140, 0.3, 8, { to: 880 })],
  listenStop: [t("sine", 880, 0, 140, 0.3, 8, { to: 440 })],
  understood: [t("sine", 880, 0, 260, 0.25, 5, { octave: 0.25 })],
  notUnderstood: [t("triangle", 349, 0, 110, 0.35, 8), t("triangle", 294, 170, 160, 0.35, 8)],
  warning: [t("triangle", 587, 0, 160, 0.35, 8), t("triangle", 415, 200, 260, 0.35, 8)],
  success: [t("sine", 659, 0, 150, 0.3, 5, { octave: 0.15 }), t("sine", 988, 120, 380, 0.3, 5, { octave: 0.15 })],
  failure: [t("triangle", 233, 0, 420, 0.4, 10, { to: 196 })],
  cancelled: [t("sine", 523, 0, 80, 0.2), t("sine", 392, 100, 120, 0.2)],
  tick: [t("sine", 1047, 0, 35, 0.15, 2)],
  locked: [587, 440, 330].map((f, i) => t("sine", f, i * 140, 120, 0.3, 8)),
  guardianAlert: [...ALERT_TRIAD, ...ALERT_TRIAD.map((n) => ({ ...n, at: n.at + 1160 }))], // repeat 700 ms after the end
  // Action motifs (played on touch, before the spoken label).
  balance: [t("sine", 659, 0, 160, 0.25, 5, { octave: 0.2 })],
  recent: [t("sine", 659, 0, 90, 0.22), t("sine", 523, 110, 110, 0.22)],
  send: [t("sine", 392, 0, 90, 0.22), t("sine", 587, 110, 120, 0.22)],
  bill: [523, 659, 784].map((f, i) => t("sine", f, i * 80, 70, 0.2)),
  scan: [t("sine", 1047, 0, 40, 0.15, 2), t("sine", 1047, 90, 40, 0.15, 2)],
  check: [t("triangle", 440, 0, 100, 0.25, 8), t("triangle", 554, 120, 140, 0.25, 8)],
  freeze: [t("triangle", 392, 0, 280, 0.25, 10)],
  neutral: [t("sine", 880, 0, 30, 0.12, 2)],
} satisfies Record<string, Tone[]>;

export type EarconName = keyof typeof EARCONS;

/** Length of an earcon in ms (speech starts 80 ms after this). */
export const earconLength = (name: EarconName) => Math.max(...EARCONS[name].map((n) => n.at + n.dur));

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

/** Create/resume the shared AudioContext. Call from a user gesture (Chrome blocks audio before one). */
export function unlockAudio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** The shared context and master gain, for tones built elsewhere (camera-tone.ts). */
export function audioOut(): { ac: AudioContext; master: GainNode } | null {
  const ac = unlockAudio();
  return ac && master ? { ac, master } : null;
}

function schedule(ac: AudioContext, out: AudioNode, tone: Tone, t0: number) {
  const start = t0 + tone.at / 1000;
  const end = start + tone.dur / 1000;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(tone.peak, start + (tone.attack ?? 5) / 1000);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  gain.connect(out);
  const partials = tone.octave ? [[1, 1], [2, tone.octave]] : [[1, 1]];
  for (const [mult, level] of partials) {
    const osc = ac.createOscillator();
    osc.type = tone.wave ?? "sine";
    osc.frequency.setValueAtTime(tone.f * mult, start);
    if (tone.to) osc.frequency.exponentialRampToValueAtTime(tone.to * mult, end);
    const partial = ac.createGain();
    partial.gain.value = level;
    osc.connect(partial).connect(gain);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}

/** Play an earcon; returns its length in ms (0 when audio is unavailable). */
export function playEarcon(name: EarconName): number {
  const ac = unlockAudio();
  if (!ac || !master) return 0;
  const t0 = ac.currentTime + 0.01;
  for (const tone of EARCONS[name]) schedule(ac, master, tone, t0);
  return earconLength(name);
}

/**
 * The hold-to-confirm tone: sine 330→660 Hz, linear over `durationMs`, sustained at 0.12.
 * Returns stop(): fades out in 60 ms (early release) and is safe to call twice.
 */
export function startHoldTone(durationMs: number): () => void {
  const ac = unlockAudio();
  if (!ac || !master) return () => {};
  const now = ac.currentTime;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.04);
  gain.connect(master);
  const osc = ac.createOscillator();
  osc.frequency.setValueAtTime(330, now);
  osc.frequency.linearRampToValueAtTime(660, now + durationMs / 1000);
  osc.connect(gain);
  osc.start(now);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    const at = ac.currentTime;
    gain.gain.cancelScheduledValues(at);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    osc.stop(at + 0.08);
  };
}
