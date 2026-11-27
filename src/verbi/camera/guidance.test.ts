import { describe, expect, it } from "vitest";
import { classify, createGuidance, type GuidanceState, type Quad } from "./guidance";
import spike from "./fixtures/spike-frames.json"; // frames measured by the spike on its fake-camera video

type Frame = (string | number)[];
const MS_PER_FRAME = 1000 / 30;

const quadOf = ([, , , x0, y0, x1, y1]: Frame): Quad | null =>
  x0 === undefined ? null : { tl: { x: +x0, y: +y0 }, tr: { x: +x1, y: +y0 }, br: { x: +x1, y: +y1 }, bl: { x: +x0, y: +y1 } };
const segment = (s: string) => spike.frames.filter((f) => f[1] === s);

/** Feeds frames at their recorded times; returns the spoken prompts, stopping at capture. */
function play(frames: Frame[]) {
  const next = createGuidance();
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

describe("createGuidance on the recorded walkthrough", () => {
  it("guides left, then closer, then captures once the page is framed", () => {
    // "hold still" is not spoken here: the page was framed 0.8 s after "move closer" and captured 0.2 s later.
    expect(play(spike.frames).map((p) => p.prompt)).toEqual(["move left", "move closer", "captured"]);
  });

  it("never speaks two prompts within 1.2 s (capture excepted)", () => {
    const times = play(spike.frames).filter((p) => p.prompt !== "captured").map((p) => p.t);
    times.slice(1).forEach((t, i) => expect(t - times[i]).toBeGreaterThanOrEqual(1200));
  });

  it("says hold still while blurred, and captures only after the blur", () => {
    const prompts = play([...segment("S4"), ...segment("S5")]);
    expect(prompts.map((p) => p.prompt)).toEqual(["hold still", "captured"]);
    expect(prompts[1].t).toBeGreaterThan(+segment("S4").at(-1)![0] * MS_PER_FRAME);
  });

  it("ignores a one-frame glitch (hysteresis)", () => {
    // 2 s of one "too far" frame with a single blurred frame at 1.67 s, past the prompt gap.
    const [, , lap, ...box] = segment("S2")[0];
    const frames = Array.from({ length: 60 }, (_, i) => (i === 50 ? [i, "S2", 5] : [i, "S2", lap, ...box]));
    expect(play(frames).map((p) => p.prompt)).toEqual(["move closer"]);
    frames[51] = [51, "S2", 5]; // three blurred frames in a row do switch
    frames[52] = [52, "S2", 5];
    expect(play(frames).map((p) => p.prompt)).toEqual(["move closer", "hold still"]);
  });
});
