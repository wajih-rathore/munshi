// "Hold it to your ear": is the phone at the ear right now? Pure checks plus one hook. Shared with /dev/ear.
import { useEffect, useState } from "react";

export type Side = "left" | "right";

/** Every ear-mode number in one place, to be tuned from the real-phone results in issue #36. */
export const EAR = {
  touchRadius: 25, // px (Touch.radiusX/Y): a cheek or ear on the glass, not a fingertip
  touches: 3, // or this many contacts at once
  betaMin: 50, // degrees (DeviceOrientation beta): the phone is held upright, like a call
  betaMax: 130,
  toneAboveSilence: 6, // dB: the mic must hear the calibration beep this far above silence
  stereoGap: 8, // dB: a smaller left/right difference means one speaker plays both channels (mono)
  volume: 0.3, // gain of private speech on the earpiece channel (the /dev/ear default)
} as const;

export type Reading = { touches: number; radiusX: number; radiusY: number; force: number; beta: number | null; gamma: number | null };
// Peaks are kept because nobody can read the screen while the phone is at their ear.
export type Sensors = Reading & { peakTouches: number; peakRadius: number; peakForce: number; atEarCount: number; cancels: number };

export const NO_SENSORS: Sensors = {
  touches: 0, radiusX: 0, radiusY: 0, force: 0, beta: null, gamma: null,
  peakTouches: 0, peakRadius: 0, peakForce: 0, atEarCount: 0, cancels: 0,
};

/** Cheek or ear on the glass (a wide touch, or several) while the phone is upright. */
export const isAtEar = (s: Reading) =>
  (Math.max(s.radiusX, s.radiusY) >= EAR.touchRadius || s.touches >= EAR.touches) &&
  s.beta !== null && s.beta >= EAR.betaMin && s.beta <= EAR.betaMax;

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

export function readTouches(e: TouchEvent): Partial<Reading> {
  const t = Array.from(e.touches);
  return {
    touches: t.length,
    radiusX: Math.max(0, ...t.map((x) => x.radiusX)),
    radiusY: Math.max(0, ...t.map((x) => x.radiusY)),
    force: Math.max(0, ...t.map((x) => x.force)),
  };
}

const TOUCH = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;

/** True while the phone is held to the ear. Listens to the whole page, and only while `on` (ear mode is on). */
export function useAtEar(on: boolean): boolean {
  const [atEar, setAtEar] = useState(false);
  useEffect(() => {
    if (!on) return;
    let r: Reading = NO_SENSORS;
    const update = (next: Partial<Reading>) => setAtEar(isAtEar((r = { ...r, ...next })));
    const onTouch = (e: TouchEvent) => update(readTouches(e));
    const onTilt = (e: DeviceOrientationEvent) => update({ beta: e.beta, gamma: e.gamma });
    TOUCH.forEach((type) => addEventListener(type, onTouch, { capture: true, passive: true }));
    addEventListener("deviceorientation", onTilt);
    return () => {
      TOUCH.forEach((type) => removeEventListener(type, onTouch, { capture: true }));
      removeEventListener("deviceorientation", onTilt);
      setAtEar(false);
    };
  }, [on]);
  return atEar;
}
