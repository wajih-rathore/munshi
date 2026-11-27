import { describe, expect, it } from "vitest";
import { clickOutcome, type ClickContext } from "./touch";

const tap: ClickContext = { selfVoicing: true, detail: 1, fromPointer: true, wasPrimed: false, heldToActivate: false };

describe("touch to hear, hold to do", () => {
  it("first tap only speaks (primes); a second tap acts", () => {
    expect(clickOutcome(tap)).toBe("prime");
    expect(clickOutcome({ ...tap, wasPrimed: true })).toBe("activate");
  });

  it("a hold already acted, so its click is ignored", () => {
    expect(clickOutcome({ ...tap, heldToActivate: true })).toBe("ignore");
  });

  it("keyboard and screen-reader clicks act at once", () => {
    expect(clickOutcome({ ...tap, detail: 0 })).toBe("activate");
    expect(clickOutcome({ ...tap, fromPointer: false })).toBe("activate");
  });

  it("with self-voicing off (TalkBack users) every activation acts", () => {
    expect(clickOutcome({ ...tap, selfVoicing: false })).toBe("activate");
  });
});
