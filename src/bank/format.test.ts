import { describe, expect, it } from "vitest";
import { dayLabel } from "./format";

describe("dayLabel", () => {
  const now = new Date("2026-11-27T10:00:00+05:00");

  it("names today and yesterday in Pakistan time", () => {
    expect(dayLabel("2026-11-27T00:30:00+05:00", now)).toBe("Today");
    expect(dayLabel("2026-11-26T23:59:00+05:00", now)).toBe("Yesterday");
    // 20:00 UTC on the 26th is already the 27th in Karachi
    expect(dayLabel("2026-11-26T20:00:00Z", now)).toBe("Today");
  });

  it("shows day and month for older dates", () => {
    expect(dayLabel("2026-11-12T15:00:00+05:00", now)).toBe("12 Nov");
  });
});
