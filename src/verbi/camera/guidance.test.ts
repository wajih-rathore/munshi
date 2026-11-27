import { describe, expect, it } from "vitest";
import { cameraTone, duckGain } from "@/verbi/audio/camera-tone";
import { alignment, classify, createGuidance, createQrSteadyWatch, smoothAlignment, type GuidanceOptions, type GuidanceState, type Quad } from "./guidance";
import spike from "./fixtures/spike-frames.json"; // frames measured by the spike on its fake-camera video

type Frame = (string | number)[];
const MS_PER_FRAME = 1000 / 30;

const quadOf = ([, , , x0, y0, x1, y1]: Frame): Quad | null =>
  x0 === undefined ? null : { tl: { x: +x0, y: +y0 }, tr: { x: +x1, y: +y0 }, br: { x: +x1, y: +y1 }, bl: { x: +x0, y: +y1 } };
const segment = (s: string) => spike.frames.filter((f) => f[1] === s);

/** Feeds frames at their recorded times; returns the spoken prompts, stopping at capture. */
function play(frames: Frame[], options?: GuidanceOptions) {
  const next = createGuidance(options);
  const prompts: { t: number; prompt: GuidanceState }[] = [];
  for (const f of frames) {
    const t = +f[0] * MS_PER_FRAME;
    const u = next({ quad: quadOf(f), sharpness: +f[2], t });
    if (u.prompt) prompts.push({ t, prompt: u.prompt });
    if (u.state === "captured") break;
  }
  return prompts;
}

describe("classify (spike rules)", () => {
  it.each([
    ["S1", "move left"],
    ["S2", "move closer"],
    ["S3", "hold still"],
    ["S4", "hold still"], // blurred: hold still before anything else
  ])("segment %s says %s on every frame", (s, state) => {
    for (const f of segment(s)) expect(classify(quadOf(f), +f[2]).state).toBe(state);
  });

  it("only framed, sharp frames count toward capture", () => {
    expect(segment("S3").every((f) => classify(quadOf(f), +f[2]).ready)).toBe(true);
    expect(segment("S4").some((f) => classify(quadOf(f), +f[2]).ready)).toBe(false);
  });

  it("asks to move back when the page spills over both edges, and searches without a page", () => {
    const huge = { tl: { x: 0, y: 0.1 }, tr: { x: 1, y: 0.1 }, br: { x: 1, y: 0.9 }, bl: { x: 0, y: 0.9 } };
    expect(classify(huge, 1000).state).toBe("move back");
    expect(classify(null, 1000).state).toBe("searching");
  });
});

/** `count` copies of one recorded frame, starting at frame index `from` (30 fps). */
const hold = (f: Frame, from: number, count: number): Frame[] => Array.from({ length: count }, (_, i) => [from + i, ...f.slice(1)]);
const [left, far, framed] = [segment("S1")[0], segment("S2")[0], segment("S3")[0]];

describe("createGuidance on the recorded walkthrough", () => {
  it("guides left, then closer, then captures once the page is framed", () => {
    // "hold still" is not spoken here: the 1 s capture comes before the 1.5 s gap after "move closer" runs out.
    expect(play(spike.frames).map((p) => p.prompt)).toEqual(["move left", "move closer", "captured"]);
  });

  it("never speaks two prompts within 1.5 s (capture excepted)", () => {
    const times = play(spike.frames).filter((p) => p.prompt !== "captured").map((p) => p.t);
    times.slice(1).forEach((t, i) => expect(t - times[i]).toBeGreaterThanOrEqual(1500));
  });

  it("says hold still while blurred, and captures after 1 s of a sharp, framed page", () => {
    const s5 = segment("S5");
    const prompts = play([...segment("S4"), ...s5, ...hold(s5.at(-1)!, +s5.at(-1)![0] + 1, 30)]);
    expect(prompts.map((p) => p.prompt)).toEqual(["hold still", "captured"]);
    expect(prompts[1].t - +s5[0][0] * MS_PER_FRAME).toBeGreaterThanOrEqual(1000);
  });

  it("waits 600 ms of alignment before saying hold still", () => {
    const prompts = play([...hold(far, 0, 60), ...hold(framed, 60, 60)]);
    expect(prompts.map((p) => p.prompt)).toEqual(["move closer", "hold still", "captured"]);
    expect(prompts[1].t - 60 * MS_PER_FRAME).toBeGreaterThanOrEqual(600);
  });

  it("never repeats a prompt within 3 s", () => {
    const prompts = play([...hold(left, 0, 15), ...hold(far, 15, 45), ...hold(left, 60, 60)]);
    expect(prompts.map((p) => p.prompt)).toEqual(["move left", "move closer", "move left"]);
    expect(prompts[2].t - prompts[0].t).toBeGreaterThanOrEqual(3000);
  });

  it("ignores a one-frame glitch (hysteresis)", () => {
    // 2 s of one "too far" frame with a single blurred frame at 1.67 s, past the prompt gap.
    const frames = hold(far, 0, 60);
    frames[50] = [50, "S2", 5];
    expect(play(frames).map((p) => p.prompt)).toEqual(["move closer"]);
    frames[51] = [51, "S2", 5]; // three blurred frames in a row do switch
    frames[52] = [52, "S2", 5];
    expect(play(frames).map((p) => p.prompt)).toEqual(["move closer", "hold still"]);
  });
});

describe("with the camera tone", () => {
  it("speaks prompts half as often", () => {
    const frames = [...hold(left, 0, 15), ...hold(far, 15, 120)];
    const [plain, toned] = [play(frames), play(frames, { tone: true })];
    expect(plain.map((p) => p.prompt)).toEqual(["move left", "move closer"]);
    expect(toned.map((p) => p.prompt)).toEqual(["move left", "move closer"]);
    expect(plain[1].t - plain[0].t).toBeLessThan(3000);
    expect(toned[1].t - toned[0].t).toBeGreaterThanOrEqual(3000);
  });

  it("can run without capturing (QR mode only wants the tone)", () => {
    expect(play(hold(framed, 0, 90), { capture: false }).map((p) => p.prompt)).toEqual(["hold still"]);
  });
});

describe("alignment score -> camera tone", () => {
  const page = (cx: number, span: number): Quad => {
    const [x0, x1, y0, y1] = [cx - span / 2, cx + span / 2, 0.5 - span / 2, 0.5 + span / 2].map((v) => Math.min(Math.max(v, 0), 1));
    return { tl: { x: x0, y: y0 }, tr: { x: x1, y: y0 }, br: { x: x1, y: y1 }, bl: { x: x0, y: y1 } };
  };
  const nonDecreasing = (xs: number[]) => xs.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(xs[i]));

  it("is 0 with no page, 1 only when ready, and in between while guiding", () => {
    expect(alignment(null, 1000)).toBe(0);
    for (const f of segment("S3")) expect(alignment(quadOf(f), +f[2])).toBe(1);
    for (const f of [...segment("S1"), ...segment("S2"), ...segment("S4")]) {
      const s = alignment(quadOf(f), +f[2]);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThan(1);
    }
  });

  it("rises as the page comes closer and as it slides into view", () => {
    const closer = [0.25, 0.35, 0.45, 0.55, 0.65].map((span) => alignment(page(0.5, span), 1000));
    nonDecreasing(closer);
    expect(closer.at(-1)).toBe(1);
    nonDecreasing([0.2, 0.3, 0.4, 0.5].map((cx) => alignment(page(cx, 0.65), 1000)));
  });

  it("maps scores to a tone that rises monotonically and stays gentle", () => {
    const tones = Array.from({ length: 101 }, (_, i) => cameraTone(i / 100));
    nonDecreasing(tones.map((t) => t.hz)); // pitch rises
    nonDecreasing(tones.map((t) => -t.gapMs)); // pulses come faster
    for (const t of [...tones, cameraTone(-1), cameraTone(2)]) {
      expect(t.hz).toBeGreaterThanOrEqual(300); // sine stays above 300 Hz (docs/DESIGN.md §6.1), inside 196-1050
      expect(t.hz).toBeLessThanOrEqual(1050);
      expect(t.peak).toBeGreaterThanOrEqual(0);
      expect(t.peak).toBeLessThanOrEqual(0.15); // no louder than the quietest earcon (tick)
    }
    expect(tones[0].peak).toBe(0); // no page: silence
    expect(tones.slice(1, -1).every((t) => t.peak > 0 && t.gapMs >= 100)).toBe(true); // pulses, never a buzz
    expect(tones[100].gapMs).toBe(0); // ready: steady
  });
});

describe("camera tone polish", () => {
  const run = (scores: number[]) => {
    const smooth = smoothAlignment();
    return scores.map(smooth);
  };

  it("does not flip between pulses and steady on alternating 0.95 and 1", () => {
    const out = run(Array.from({ length: 40 }, (_, i) => (i % 2 ? 1 : 0.95)));
    expect(out.every((s) => cameraTone(s).gapMs > 0)).toBe(true); // always pulses
    const alt = run(Array.from({ length: 40 }, (_, i) => (i % 2 ? 0.95 : 1)));
    expect(alt.every((s) => cameraTone(s).gapMs > 0)).toBe(true); // also when it starts on 1
  });

  it("reaches steady only after a full window of ready frames, and falls back at once on a miss", () => {
    const out = run([0.9, 1, 1, 1, 1, 1, 1, 0.9]);
    expect(out.slice(0, 5).every((s) => s < 1)).toBe(true);
    expect(out[5]).toBe(1);
    expect(out[6]).toBe(1);
    expect(out[7]).toBeLessThan(1);
  });

  it("ducks the tone about 12 dB while speaking", () => {
    expect(duckGain(false)).toBe(1);
    expect(20 * Math.log10(duckGain(true))).toBeCloseTo(-12, 1);
  });

  it("QR: fires after 4 s of steady tone, never on pulses, and stays fired", () => {
    const watch = createQrSteadyWatch();
    expect(watch(1, 0)).toBe(false);
    expect(watch(1, 3999)).toBe(false);
    expect(watch(0.9, 4000)).toBe(false); // the steady tone broke: the clock restarts
    expect(watch(1, 4100)).toBe(false);
    expect(watch(1, 8100)).toBe(true);
    expect(watch(0.5, 8200)).toBe(true);
  });
});
