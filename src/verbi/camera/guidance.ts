// Spoken framing guidance for the bill camera. Ported from the camera-ocr spike (docs/04, Result 4):
// detect the page with jscanify's contour method on a 360 px wide frame, check sharpness, then turn
// that into one short instruction. Emits events only; the screen decides what to speak.
import type { Mat } from "@techstark/opencv-js";
import { type CV, loadCv } from "./cv";

export type Pt = { x: number; y: number };
/** Page corners in 0..1 frame coordinates (multiply by the video size for pixels). */
export type Quad = { tl: Pt; tr: Pt; br: Pt; bl: Pt };
export type GuidanceState =
  | "searching"
  | "move left"
  | "move right"
  | "move up"
  | "move down"
  | "move back"
  | "move closer"
  | "hold still"
  | "captured";
/** `prompt` is set when the screen should speak; `state` is for display; `aligned` = framed and sharp right now. */
export type GuidanceUpdate = { state: GuidanceState; prompt?: GuidanceState; aligned: boolean };

export const DETECT_WIDTH = 360; // 24 ms/frame median in the spike; 720 px took 84 ms
// Laplacian variance: sharp spike frames 540-5260, blurred 7-9.
// shortcut: tuned on the synthetic spike video only; recalibrate on real phone frames before relying on it.
const BLUR_MIN = 200;
const EDGE = 0.02; // a corner this close to the frame edge means the page is cut off
const MIN_AREA = 0.04; // smaller "pages" are noise
const MIN_SPAN = 0.6; // the page must fill 60% of the frame's width or height
const SWITCH_FRAMES = 3; // hysteresis: a new state must persist this many frames before it is shown
// Prompt timing from docs/DESIGN.md (B4 Camera).
const PROMPT_GAP_MS = 1500; // at most one new spoken prompt per gap
const REPEAT_GAP_MS = 3000; // never the same prompt twice within this
const HOLD_STILL_MS = 600; // aligned this long before "hold still" is spoken
const CAPTURE_MS = 1000; // aligned this long before auto-capture
const TONE_SLOWDOWN = 2; // with the camera tone on, words are the backup: prompts come half as often

const bounds = (q: Quad) => {
  const xs = [q.tl.x, q.tr.x, q.br.x, q.bl.x];
  const ys = [q.tl.y, q.tr.y, q.br.y, q.bl.y];
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
};

/** Per-frame verdict (the spike's rules). `ready` = framed and sharp, counts toward capture. */
export function classify(quad: Quad | null, sharpness: number): { state: Exclude<GuidanceState, "captured">; ready: boolean } {
  if (sharpness < BLUR_MIN) return { state: "hold still", ready: false };
  if (!quad) return { state: "searching", ready: false };
  const [x0, x1, y0, y1] = bounds(quad);
  if ((x1 - x0) * (y1 - y0) < MIN_AREA) return { state: "searching", ready: false };
  const [l, r, t, b] = [x0 <= EDGE, x1 >= 1 - EDGE, y0 <= EDGE, y1 >= 1 - EDGE];
  const state = (l && r) || (t && b) ? "move back"
    : l ? "move left" : r ? "move right" : t ? "move up" : b ? "move down"
    : Math.max(x1 - x0, y1 - y0) < MIN_SPAN ? "move closer"
    : "hold still";
  return { state, ready: state === "hold still" };
}

/**
 * How lined up the page is, for the camera tone: 0 = no page; rises as the page fills the frame and comes fully into
 * view; 1 only when classify() says ready (framed and sharp), so a steady tone always means "hold still".
 */
export function alignment(quad: Quad | null, sharpness: number): number {
  const { state, ready } = classify(quad, sharpness);
  if (ready) return 1;
  if (!quad || state === "searching") return 0;
  const [x0, x1, y0, y1] = bounds(quad);
  const fill = Math.min(Math.max(x1 - x0, y1 - y0) / MIN_SPAN, 1);
  const cut = [x0 <= EDGE, x1 >= 1 - EDGE, y0 <= EDGE, y1 >= 1 - EDGE].filter(Boolean).length;
  return 0.9 * fill * (1 - 0.2 * cut);
}

const SMOOTH_FRAMES = 5; // about a quarter second of frames
const QR_STEADY_MS = 4000; // a steady tone this long with no code decoded means the tone is following the wrong rectangle

/**
 * Moving average over the last few alignment scores, so detector jitter does not flutter the tone. The window counts
 * as full from the start (missing frames are 0), so the result is exactly 1 only after SMOOTH_FRAMES ready frames in a row.
 */
export function smoothAlignment(frames = SMOOTH_FRAMES) {
  const window: number[] = [];
  return (score: number) => {
    window.push(score);
    if (window.length > frames) window.shift();
    return window.reduce((a, b) => a + b, 0) / frames;
  };
}

/**
 * QR mode: feed the smoothed score each frame (t in ms). Returns true once the steady tone (score 1) has run
 * QR_STEADY_MS without a decode (a decode ends the scan), and stays true for the rest of the run.
 */
export function createQrSteadyWatch(ms = QR_STEADY_MS) {
  let since: number | undefined, fired = false;
  return (score: number, t: number) => {
    since = score === 1 ? (since ?? t) : undefined;
    return (fired ||= since !== undefined && t - since >= ms);
  };
}

export type GuidanceOptions = {
  tone?: boolean; // the camera tone is on: speak prompts less often
  capture?: boolean; // false = never auto-capture (QR mode runs guidance only to drive the tone)
};

/** Stateful guidance: feed one sample per processed frame (t in ms). */
export function createGuidance({ tone = false, capture = true }: GuidanceOptions = {}) {
  const slow = tone ? TONE_SLOWDOWN : 1;
  let shown: GuidanceState | undefined, candidate: GuidanceState | undefined, spoken: GuidanceState | undefined;
  let streak = 0, lastPromptAt = -Infinity, alignedSince: number | undefined;
  const spokenAt = new Map<GuidanceState, number>();
  return ({ quad, sharpness, t }: { quad: Quad | null; sharpness: number; t: number }): GuidanceUpdate => {
    const { state, ready } = classify(quad, sharpness);
    alignedSince = ready ? (alignedSince ?? t) : undefined;
    const steady = alignedSince === undefined ? 0 : t - alignedSince;
    // Capture skips the prompt gap: it ends the scan, and the user should not keep holding.
    if (capture && steady >= CAPTURE_MS) return { state: "captured", prompt: "captured", aligned: true };
    streak = state === candidate ? streak + 1 : 1;
    candidate = state;
    if (streak >= SWITCH_FRAMES) shown = state;
    if (
      shown &&
      shown !== spoken &&
      t - lastPromptAt >= PROMPT_GAP_MS * slow &&
      t - (spokenAt.get(shown) ?? -Infinity) >= REPEAT_GAP_MS * slow &&
      !(ready && steady < HOLD_STILL_MS) // passing through alignment is not a reason to say "hold still"
    ) {
      spoken = shown;
      lastPromptAt = t;
      spokenAt.set(shown, t);
      return { state: shown, prompt: shown, aligned: ready };
    }
    return { state: shown ?? state, aligned: ready };
  };
}

/** Largest contour's corners, ported from jscanify 1.4 (MIT) findPaperContour + getCornerPoints,
 *  with the per-contour Mats freed (jscanify leaks them, which adds up at 20+ frames a second). */
export function findQuad(cv: CV, img: Mat): Quad | null {
  const edges = new cv.Mat(), blur = new cv.Mat(), thresh = new cv.Mat();
  const contours = new cv.MatVector(), hierarchy = new cv.Mat();
  try {
    cv.Canny(img, edges, 50, 200);
    cv.GaussianBlur(edges, blur, new cv.Size(3, 3), 0, 0, cv.BORDER_DEFAULT);
    cv.threshold(blur, thresh, 0, 255, cv.THRESH_OTSU);
    cv.findContours(thresh, contours, hierarchy, cv.RETR_CCOMP, cv.CHAIN_APPROX_SIMPLE);
    let best: Mat | null = null, bestArea = 0;
    for (let i = 0; i < contours.size(); i++) {
      const c = contours.get(i), area = cv.contourArea(c);
      if (area > bestArea) {
        best?.delete();
        best = c;
        bestArea = area;
      } else c.delete();
    }
    if (!best) return null;
    // Each corner is the contour point farthest from the centre in its quadrant.
    const { center } = cv.minAreaRect(best);
    const far: Partial<Record<keyof Quad, { p: Pt; d: number }>> = {};
    for (let i = 0; i < best.data32S.length; i += 2) {
      const p = { x: best.data32S[i], y: best.data32S[i + 1] };
      const [left, right, top, bottom] = [p.x < center.x, p.x > center.x, p.y < center.y, p.y > center.y];
      const k = top && left ? "tl" : top && right ? "tr" : bottom && left ? "bl" : bottom && right ? "br" : null;
      const d = Math.hypot(p.x - center.x, p.y - center.y);
      if (k && d > (far[k]?.d ?? 0)) far[k] = { p, d };
    }
    best.delete();
    const { tl, tr, br, bl } = far;
    if (!tl || !tr || !br || !bl) return null;
    const n = ({ p }: { p: Pt }) => ({ x: Math.min(Math.max(p.x / img.cols, 0), 1), y: Math.min(Math.max(p.y / img.rows, 0), 1) });
    return { tl: n(tl), tr: n(tr), br: n(br), bl: n(bl) };
  } finally {
    for (const m of [edges, blur, thresh, contours, hierarchy]) m.delete();
  }
}

/** Variance of the Laplacian of the grey image: low means blurred. */
export function sharpness(cv: CV, img: Mat): number {
  const gray = new cv.Mat(), lap = new cv.Mat(), mean = new cv.Mat(), sd = new cv.Mat();
  cv.cvtColor(img, gray, cv.COLOR_RGBA2GRAY);
  cv.Laplacian(gray, lap, cv.CV_64F);
  cv.meanStdDev(lap, mean, sd);
  const v = sd.data64F[0] ** 2;
  for (const m of [gray, lap, mean, sd]) m.delete();
  return v;
}

/** Runs guidance on a playing video until "captured" or stop(). Loads opencv.js on first use.
 *  The update for "captured" carries the quad to pass to captureDocument(). */
export async function startGuidance(
  video: HTMLVideoElement,
  onUpdate: (u: GuidanceUpdate & { quad: Quad | null; sharpness: number }) => void,
  options?: GuidanceOptions,
): Promise<() => void> {
  const { cv } = await loadCv();
  if (!video.videoWidth) await new Promise((r) => video.addEventListener("loadedmetadata", r, { once: true }));
  const canvas = document.createElement("canvas");
  canvas.width = DETECT_WIDTH;
  canvas.height = Math.round((DETECT_WIDTH * video.videoHeight) / video.videoWidth);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const next = createGuidance(options);
  let stopped = false;
  const step = () => {
    if (stopped) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = cv.imread(canvas);
    const quad = findQuad(cv, img), sharp = sharpness(cv, img);
    img.delete();
    const u = next({ quad, sharpness: sharp, t: performance.now() });
    if (u.state === "captured") stopped = true;
    else video.requestVideoFrameCallback(step);
    onUpdate({ ...u, quad, sharpness: sharp });
  };
  video.requestVideoFrameCallback(step);
  return () => {
    stopped = true;
  };
}
