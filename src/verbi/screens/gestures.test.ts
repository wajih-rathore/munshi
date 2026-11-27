import { describe, expect, it } from "vitest";
import { clickToggles, releaseOf, startsTalk } from "./gestures";

const press = { dx: 0, dy: 0, ms: 100, talking: false, twoFinger: false };

describe("talk surface gestures", () => {
  it("a short still press toggles listening", () => {
    expect(releaseOf(press)).toBe("talk_toggle");
  });

  it("a press held past 200 ms talks, and its release ends the talk", () => {
    expect(startsTalk({ ...press, ms: 200 })).toBe(true);
    expect(releaseOf({ ...press, ms: 900, talking: true })).toBe("talk_end");
  });

  it("a talk that started ends as a talk even if the finger slid", () => {
    expect(releaseOf({ ...press, dx: 120, talking: true })).toBe("talk_end");
  });

  it("two fingers repeat and never start a talk", () => {
    expect(startsTalk({ ...press, ms: 400, twoFinger: true })).toBe(false);
    expect(releaseOf({ ...press, twoFinger: true })).toBe("repeat");
  });

  it("horizontal travel of 64 px is a swipe, with direction", () => {
    expect(startsTalk({ ...press, ms: 250, dx: -30 })).toBe(false);
    expect(releaseOf({ ...press, dx: -64 })).toBe("swipe_left");
    expect(releaseOf({ ...press, dx: 80, dy: 10 })).toBe("swipe_right");
  });

  it("tremor under 16 px still counts as a tap; diagonal drags mean nothing", () => {
    expect(releaseOf({ ...press, dx: 10, dy: 8 })).toBe("talk_toggle");
    expect(releaseOf({ ...press, dx: 70, dy: 70 })).toBe(null);
    expect(releaseOf({ ...press, dx: 30, ms: 300 })).toBe(null);
  });

  it("a click toggles only when no pointer tap already did (TalkBack, keyboard)", () => {
    expect(clickToggles(0, false)).toBe(true); // Enter, or TalkBack's accessibility click
    expect(clickToggles(1, false)).toBe(true); // a click with no touch before it
    expect(clickToggles(0, true)).toBe(true);
    expect(clickToggles(1, true)).toBe(false); // the click after a tap the release already toggled
  });
});
