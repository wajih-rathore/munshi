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

  it("TalkBack double-tap as a short touch plus click: the lift is silent, two double-taps sign", () => {
    const tap = (at: number): HoldEvent[] => [{ type: "press", at }, { type: "lift", at: at + 80 }, { type: "activate" }];
    expect(run([{ type: "press", at: 0 }, { type: "lift", at: 80 }])).toEqual(HOLD_IDLE); // no "Cancelled": the click decides
    expect(run(tap(0)).phase).toBe("armed");
    expect(run([...tap(0), { type: "press", at: 500 }, { type: "lift", at: 580 }]).phase).toBe("armed"); // still armed
    expect(run([...tap(0), ...tap(500)]).phase).toBe("done");
    expect(run([{ type: "press", at: 0 }, { type: "lift", at: 1500 }]).phase).toBe("done"); // a full hold still signs
  });

  it("TalkBack double-tap and hold (contextmenu) signs; a short tap alone never does", () => {
    expect(run([{ type: "long_press" }]).phase).toBe("done");
    expect(run([{ type: "press", at: 0 }, { type: "long_press" }]).phase).toBe("done");
    expect(run([{ type: "press", at: 0 }, { type: "release", at: 80 }]).phase).toBe("idle");
    expect(run([{ type: "press", at: 0 }, { type: "lift", at: 80 }]).phase).toBe("idle");
  });

  it("stays done until reset, and a second press does not restart it", () => {
    const done = run([{ type: "press", at: 0 }, { type: "tick", at: 1500 }]);
    expect(holdReducer(done, { type: "press", at: 2000 }).phase).toBe("done");
    expect(holdReducer(done, { type: "reset" })).toEqual(HOLD_IDLE);
  });
});
