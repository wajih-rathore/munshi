// Vibration patterns (docs/DESIGN.md §6). navigator.vibrate exists only on Android Chrome: elsewhere every call is a no-op.

export const HAPTICS = {
  listenStart: [30],
  listenStop: [30],
  notUnderstood: [30, 200, 30],
  warning: [300],
  // 1500 ms with rising duty: the hold-to-confirm feel.
  hold: [20, 200, 30, 170, 40, 140, 55, 110, 70, 85, 90, 60, 115, 40, 140, 20, 115],
  success: [50, 70, 50],
  failure: [60, 60, 60, 60, 60],
  cancelled: [20],
  locked: [700],
  guardianAlert: [200, 100, 200, 100, 400],
  activate: [15],
  tick: [10],
  early: [20], // pressed before it was allowed (e.g. thumbprint during read-back)
} satisfies Record<string, number[]>;

export type HapticName = keyof typeof HAPTICS;

/** Vibrate a named pattern. Returns false where vibration is unsupported or blocked (no user gesture yet). */
export function haptic(name: HapticName): boolean {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
  return navigator.vibrate(HAPTICS[name]);
}

/** Stop any running pattern (early release of a hold). */
export function stopHaptics(): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(0);
}
