// Pure verdicts for /dev/ear, kept out of the component so the thresholds are unit tested.
export type Side = "left" | "right";

/** Mic levels (dB) for a tone on each channel and for silence. The louder channel is the bottom speaker, next to the bottom mic. */
export function channelVerdict(left: number, right: number, silence: number): { text: string; ear: Side | null } {
  if (Math.max(left, right) < silence + 6) return { text: "Inconclusive: the mic did not hear the tone (turn media volume up)", ear: null };
  if (Math.abs(left - right) < 8) return { text: "Mono: both channels come from the same speaker", ear: null };
  const ear: Side = left < right ? "left" : "right";
  return { text: `Stereo: earpiece is ${ear.toUpperCase()}`, ear };
}

export type Reading = { touches: number; radiusX: number; radiusY: number; force: number; beta: number | null; gamma: number | null };
// Peaks are kept because nobody can read the screen while the phone is at their ear.
export type Sensors = Reading & { peakTouches: number; peakRadius: number; peakForce: number; atEarCount: number; cancels: number };

export const NO_SENSORS: Sensors = {
  touches: 0, radiusX: 0, radiusY: 0, force: 0, beta: null, gamma: null,
  peakTouches: 0, peakRadius: 0, peakForce: 0, atEarCount: 0, cancels: 0,
};

/** Cheek or ear on the glass (a wide touch, or several) while the phone is upright. */
export const isAtEar = (s: Reading) =>
  (Math.max(s.radiusX, s.radiusY) >= 25 || s.touches >= 3) && s.beta !== null && s.beta >= 50 && s.beta <= 130;

export function withReading(s: Sensors, r: Partial<Reading>): Sensors {
  const n = { ...s, ...r };
  return {
    ...n,
    peakTouches: Math.max(s.peakTouches, n.touches),
    peakRadius: Math.max(s.peakRadius, n.radiusX, n.radiusY),
    peakForce: Math.max(s.peakForce, n.force),
    atEarCount: s.atEarCount + Number(isAtEar(n) && !isAtEar(s)),
  };
}
