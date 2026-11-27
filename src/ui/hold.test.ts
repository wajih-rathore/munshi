import { describe, expect, it } from "vitest";
import { HOLD_IDLE, holdReducer, type HoldEvent, type HoldState } from "./hold";

const run = (events: HoldEvent[], from: HoldState = HOLD_IDLE) => events.reduce((s, e) => holdReducer(s, e, 1500), from);

describe("hold to confirm", () => {
  it("confirms when the timer fires while still held", () => {
    expect(run([{ type: "press", at: 100 }, { type: "tick", at: 1600 }]).phase).toBe("done");
  });

  it("confirms on a release at or after the full duration", () => {
    expect(run([{ type: "press", at: 0 }, { type: "release", at: 1500 }]).phase).toBe("done");
  });

  it("cancels on an early release, and an early timer tick keeps holding", () => {
    expect(run([{ type: "press", at: 0 }, { type: "release", at: 1499 }]).phase).toBe("idle");
    expect(run([{ type: "press", at: 0 }, { type: "tick", at: 1400 }]).phase).toBe("holding");
  });

  it("never confirms when the browser cancels the pointer", () => {
    expect(run([{ type: "press", at: 0 }, { type: "cancel" }, { type: "release", at: 5000 }]).phase).toBe("idle");
  });

  it("keyboard / screen reader: the first activation arms, the second confirms, blur disarms", () => {
    expect(run([{ type: "activate" }]).phase).toBe("armed");
    expect(run([{ type: "activate" }, { type: "activate" }]).phase).toBe("done");
    expect(run([{ type: "activate" }, { type: "blur" }, { type: "activate" }]).phase).toBe("armed");
  });

  it("stays done until reset, and a second press does not restart it", () => {
    const done = run([{ type: "press", at: 0 }, { type: "tick", at: 1500 }]);
    expect(holdReducer(done, { type: "press", at: 2000 }).phase).toBe("done");
    expect(holdReducer(done, { type: "reset" })).toEqual(HOLD_IDLE);
  });
});
